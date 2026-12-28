/** Round-360g agent-2 sweep: a product donation receipt says the lot is retired once and no cash is paid. */
import { describe, expect, test } from 'bun:test';
import { receiptLinesFromDetails } from '../src/game/settlement-preview.ts';
import { DONATION_RECEIPT_LINE } from '../../farmbench/tools/registry/community.ts';

describe('donation receipt line', () => {
  test('shows the retirement line on the receipt', () => {
    const lines = receiptLinesFromDetails({ receiptLine: DONATION_RECEIPT_LINE });
    expect(lines.some((line) => line.value === DONATION_RECEIPT_LINE)).toBe(
      true,
    );
    expect(DONATION_RECEIPT_LINE).toContain('retired once');
    expect(DONATION_RECEIPT_LINE).toContain('no cash is paid');
  });
});
