import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateInvoice, formatInr, SUBSCRIPTION_PLANS } from './billing';

test('starting plan price is exactly ₹5,000 per month', () => {
  const minMonthly = Math.min(...SUBSCRIPTION_PLANS.map((p) => p.monthlyPriceInr));
  assert.equal(minMonthly, 5000);
});

test('monthly Starter invoice calculates 18% GST accurately', () => {
  const inv = calculateInvoice('starter', 'monthly');
  assert.equal(inv.baseSubtotalInr, 5000);
  assert.equal(inv.annualDiscountInr, 0);
  assert.equal(inv.couponDiscountInr, 0);
  assert.equal(inv.taxableAmountInr, 5000);
  assert.equal(inv.gstInr, 900);
  assert.equal(inv.totalInr, 5900);
});

test('annual Growth invoice applies 20% discount and APEX10 coupon correctly', () => {
  const inv = calculateInvoice('growth', 'annual', 'apex10');
  assert.equal(inv.monthsBilled, 12);
  assert.equal(inv.baseSubtotalInr, 179988);
  assert.equal(inv.annualDiscountInr, 35998);
  const afterAnnual = 179988 - 35998;
  assert.equal(inv.couponCode, 'APEX10');
  assert.equal(inv.couponDiscountInr, Math.round(afterAnnual * 0.1));
  assert.equal(inv.taxableAmountInr, afterAnnual - inv.couponDiscountInr);
  assert.equal(inv.gstInr, Math.round(inv.taxableAmountInr * 0.18));
  assert.equal(inv.totalInr, inv.taxableAmountInr + inv.gstInr);
});

test('invalid coupon code does not apply any discount', () => {
  const inv = calculateInvoice('starter', 'monthly', 'FAKE99');
  assert.equal(inv.couponCode, null);
  assert.equal(inv.couponDiscountInr, 0);
  assert.equal(inv.totalInr, 5900);
});

test('formatInr formats Indian grouping cleanly', () => {
  assert.equal(formatInr(5000), '₹5,000');
  assert.equal(formatInr(14999), '₹14,999');
  assert.equal(formatInr(179988), '₹1,79,988');
});
