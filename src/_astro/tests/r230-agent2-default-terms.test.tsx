/** Round-230 agent-2 sweep: buyer default terms are visible on the contract book. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ContractTermsView } from '../src/api/types.ts';
import { ContractBook } from '../src/components/game/contract-book.tsx';

describe('contract book buyer default terms', () => {
  test('prints the haircut, collection delay and recovery cost', () => {
    const book = {
      feeBands: [],
      settlementReceiptsCents: 0,
      defaultMarkers: [],
      blacklistedBuyers: [],
      appealEvidenceReady: false,
      contracts: [],
      receivables: [],
      negotiations: [],
      buyerDefaultHaircutPct: 0.5,
      buyerDefaultCollectionDelayDays: 30,
      buyerDefaultCollectionRecoveryPct: 0,
    } as unknown as ContractTermsView;
    const text = renderToStaticMarkup(createElement(ContractBook, { book }));
    expect(text).toContain('Buyer default terms: 50% haircut');
    expect(text).toContain('30-day collection delay');
    expect(text).toContain('0% recovered on collection');
  });
});
