/** Round-373g agent-2 sweep: a CRP contract record renders its contract card in ProgramRecordSections. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView } from '../src/api/types.ts';
import { ProgramRecordSections } from '../src/components/game/programs-desk.tsx';

describe('CRP contract card', () => {
  test('lists the contract terms from a CRP record', () => {
    const record = {
      id: 'CRP-1',
      kind: 'crp_contract',
      fields: {
        contractYears: 10,
        annualPaymentCents: 120_000,
        practice: 'cover_crop',
      },
    } as unknown as EntityRecordView;
    const html = renderToStaticMarkup(
      createElement(ProgramRecordSections, { record, currentDay: 10 }),
    );
    expect(html).toContain('CRP contract');
    expect(html).toContain('Contract Years');
    expect(html).toContain('$1,200.00');
    expect(html).toContain('cover_crop');
  });
});
