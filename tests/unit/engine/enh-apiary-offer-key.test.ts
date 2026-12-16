/**
 * Offer-identity canonicalization behind the apiary deposit, refund and
 * settlement once-keys: the window days are GDD-derived and may regenerate,
 * while year plus field is the stable identity a settlement may rely on.
 */
import { describe, expect, test } from 'bun:test';
import {
  pollinationDepositOnceKey,
  pollinationDepositRefundOnceKey,
  pollinationOfferKey,
  pollinationSettlementOnceKey,
} from '../../../src/farmbench/engine/apiary-booking-fee.ts';

// @lat: [[unit-engine#Engine unit tests#enh-apiary-offer-key]]
describe('apiary offer identity', () => {
  test('fielded offer ids strip the weather-derived window days', () => {
    expect(pollinationOfferKey('POLL-1-F001-60-240')).toBe('POLL-1-F001');
  });

  test('fieldless offer ids keep the contracted year', () => {
    expect(pollinationOfferKey('POLL-1-60-240')).toBe('POLL-1');
  });

  test('a non-offer id has no canonical identity', () => {
    expect(pollinationOfferKey('POLL-ORPHAN')).toBeUndefined();
    expect(pollinationOfferKey('CONTRACT-1-60-240')).toBeUndefined();
  });

  test('deposit, refund and settlement share the identity and add a domain', () => {
    expect(pollinationDepositOnceKey('POLL-1-F001-60-240')).toBe(
      'apiary:pollination-booking-deposit:POLL-1-F001',
    );
    expect(pollinationDepositRefundOnceKey('POLL-1-F001-60-241')).toBe(
      'apiary:pollination-booking-refund:POLL-1-F001',
    );
    expect(pollinationSettlementOnceKey('POLL-1-F001-61-240', 1)).toBe(
      'apiary:pollination-settlement:POLL-1-F001:1',
    );
  });

  test('a regenerated window cannot re-key a settlement', () => {
    expect(pollinationDepositRefundOnceKey('POLL-1-F001-60-240')).toBe(
      pollinationDepositRefundOnceKey('POLL-1-F001-55-230'),
    );
  });
});
