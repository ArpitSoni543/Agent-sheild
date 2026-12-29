import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, LogOut, Mail, Send, X } from 'lucide-react';
import {
  clearCachedGmailToken,
  initGoogleAuth,
  signInWithGoogleForGmail,
  signOutGoogle,
} from '../lib/firebaseAuth';

const HELPDESK_EMAIL = 'harshit998ops@gmail.com';

interface SentTicket {
  ticketRef: string;
  recipient: string;
  subject: string;
  category: string;
  priority: string;
  sentAt: string;
  gmailMessageId: string | null;
}

export function HelpDeskView() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [category, setCategory] = useState('Security Architecture');
  const [priority, setPriority] = useState('Normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState<SentTicket | null>(null);
  const [sentHistory, setSentHistory] = useState<SentTicket[]>([]);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setSenderName((prev) => prev || signedInUser.displayName || '');
        setSenderEmail((prev) => prev || signedInUser.email || '');
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await signInWithGoogleForGmail();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setSenderName((prev) => prev || result.user.displayName || '');
      setSenderEmail((prev) => prev || result.user.email || '');
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setUser(null);
    setAccessToken(null);
  };

  const handleReviewBeforeSend = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSendSuccess(null);

    if (!accessToken) {
      setFormError('Please sign in with Google first to send your message via Gmail.');
      return;
    }
    if (!senderName.trim() || !subject.trim() || !message.trim()) {
      setFormError('Please fill in your name, subject, and message.');
      return;
    }
    if (senderEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setFormError('Please enter a valid reply email address.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmedSend = async () => {
    if (!accessToken) return;
    setSending(true);
    setFormError(null);
    try {
      const res = await fetch('/api/helpdesk/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderEmail: senderEmail.trim(),
          category,
          priority,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearCachedGmailToken();
        setAccessToken(null);
        setConfirmOpen(false);
        setAuthNotice('Your Gmail session expired. Please sign in with Google again to send this message.');
        return;
      }
      if (!res.ok) {
        setConfirmOpen(false);
        setFormError(data.error || `Failed to send email (HTTP ${res.status}).`);
        return;
      }

      const ticket: SentTicket = {
        ticketRef: data.ticketRef,
        recipient: data.recipient,
        subject: subject.trim(),
        category,
        priority,
        sentAt: data.sentAt,
        gmailMessageId: data.gmailMessageId,
      };
      setSendSuccess(ticket);
      setSentHistory((prev) => [ticket, ...prev]);
      setSubject('');
      setMessage('');
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setFormError(err instanceof Error ? err.message : 'Network error sending email.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Direct Engineering Support · Delivered via Gmail to {HELPDESK_EMAIL}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Help Desk & Contact
          </h1>
        </div>
        {user && accessToken && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-600">
              Connected as <span className="font-semibold text-slate-900">{user.email}</span>
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3 items-start">
        {/* Main Contact / Gmail Dispatch Column */}
        <section className="lg:col-span-2 rounded-lg border border-slate-200 bg-white p-6">
          {isCheckingAuth ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Checking Gmail connection…
            </div>
          ) : !accessToken ? (
            <div className="py-6 space-y-5">
              <div className="space-y-2">
                <Mail className="h-5 w-5 text-slate-700" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">
                  Connect Gmail to send your support request
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 max-w-xl">
                  Sign in with Google to send your Help Desk message directly to{' '}
                  <span className="font-mono font-semibold text-slate-900">{HELPDESK_EMAIL}</span>{' '}
                  using your Gmail account. You will review and confirm the exact message before it is sent.
                </p>
              </div>

              {authNotice && (
                <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  {authNotice}
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                        aria-hidden="true"
                      >
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'Connecting…' : 'Sign in with Google'}
                    </span>
                  </div>
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Permission requested: send email via Gmail on your behalf when you confirm a Help Desk message.
              </p>
            </div>
          ) : (
            <form onSubmit={handleReviewBeforeSend} className="space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">
                  Submit a Support Request
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Recipient is fixed to <span className="font-mono text-slate-800">{HELPDESK_EMAIL}</span>.
                </p>
              </div>

              {sendSuccess && (
                <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      Message sent to {sendSuccess.recipient} ({sendSuccess.ticketRef})
                    </p>
                    <p className="mt-0.5">
                      Subject: {sendSuccess.subject}
                      {sendSuccess.gmailMessageId ? ` · Gmail ID: ${sendSuccess.gmailMessageId}` : ''}
                    </p>
                  </div>
                </div>
              )}

              {formError && (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Your Name
                  <input
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Reply-To Email
                  <input
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Category
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option>Security Architecture</option>
                    <option>Policy Configuration</option>
                    <option>Self-Hosted Deployment</option>
                    <option>Bug Report</option>
                    <option>Partnership & Demo</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Priority
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option>Normal</option>
                    <option>High</option>
                    <option>Urgent Incident</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs font-medium text-slate-700">
                Subject
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your question or incident"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Message
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share relevant policy rules, tool names, or deployment details…"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <div className="flex items-center justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Review & Send via Gmail
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Right rail: Contact info + Sent confirmations + Quick Help */}
        <aside className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900">Direct Contact</h2>
            <p className="font-mono text-xs text-slate-800 break-all">{HELPDESK_EMAIL}</p>
            <p className="text-xs leading-relaxed text-slate-600">
              Maintained by Team APEX SYNDICATE for AgentShield pilots, security questions, and custom MCP integration help.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Common Questions</h2>
            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-slate-900">How do I test tamper detection?</p>
                <p className="mt-0.5 text-slate-600">Open Approvals and click &ldquo;Tamper → ₹50,000&rdquo; on any request to verify HTTP 403 SHA-256 rejection.</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Does Gemini block tool calls?</p>
                <p className="mt-0.5 text-slate-600">No. Deterministic code handles every ALLOW/DENY decision; the Gemini advisor only writes non-blocking review notes.</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Can I export logs for DPDP audits?</p>
                <p className="mt-0.5 text-slate-600">Yes. Open Audit Ledger to verify the hash chain and download CSV or JSON logs.</p>
              </div>
            </div>
          </div>

          {sentHistory.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Sent This Session</h2>
              <div className="divide-y divide-slate-100 text-xs">
                {sentHistory.map((item) => (
                  <div key={item.ticketRef} className="py-2 first:pt-0 last:pb-0">
                    <p className="font-semibold text-slate-900">{item.subject}</p>
                    <p className="text-slate-500 font-mono text-[11px]">
                      {item.ticketRef} · {item.priority}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Explicit Confirmation Modal before sending via Gmail */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-send-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="confirm-send-title" className="text-base font-semibold text-slate-900">
                  Confirm Gmail Message
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  This will send an email from your signed-in Google account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Close confirmation dialog"
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
              <div>
                <span className="font-semibold text-slate-600">To: </span>
                <span className="font-mono text-slate-900">{HELPDESK_EMAIL}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-600">From: </span>
                <span className="text-slate-900">
                  {senderName} ({senderEmail || user?.email})
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-600">Subject: </span>
                <span className="text-slate-900">
                  [AgentShield Help Desk · {priority}] {subject}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-2">
                <p className="whitespace-pre-wrap text-slate-700 max-h-40 overflow-y-auto">{message}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={sending}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmedSend}
                disabled={sending}
                className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {sending ? 'Sending…' : 'Confirm & Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
