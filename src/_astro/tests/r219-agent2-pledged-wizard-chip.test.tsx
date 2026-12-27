/** Round-219 agent-2 sweep: grain sale wizard marks pledged lots with their lien state. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SaleableLotView } from '../src/game/desk-views.ts';
import { GrainSaleWizard } from '../src/components/game/grain-sale-wizard.tsx';

function lot(overrides: Partial<SaleableLotView> = {}): SaleableLotView {
  return {
    lotId: 'L-1',
    cropId: 'corn',
    quantity: 100,
    unit: 'bu',
    grade: 'No. 2',
    basePriceCentsPerUnit: 450,
    netQuoteCentsPerUnit: 440,
    moisturePct: 15,
    testWeightLbPerBu: 56,
    wetHoldingHours: 0,
    wetHoldingLimitHours: 24,
    phiViolated: false,
    sampleGradeSuspected: false,
    ...overrides,
  } as SaleableLotView;
}

function renderWizard(lots: readonly SaleableLotView[]): string {
  return renderToStaticMarkup(
    createElement(GrainSaleWizard, {
      lots,
      actions: [],
      onOpenAction: () => undefined,
      onClose: () => undefined,
    }),
  );
}

describe('grain sale wizard pledged lot chip', () => {
  test('marks a pledged lot with its lien tool', () => {
    const text = renderWizard([lot({ pledged: true, lienTool: 'pay_off_lien' })]);
    expect(text).toContain('lien held');
    expect(text).toContain('Pay Off Lien');
  });

  test('marks a lien-released lot without the hold chip', () => {
    const text = renderWizard([lot({ lienReleased: true })]);
    expect(text).toContain('lien released');
    expect(text).not.toContain('lien held');
  });
});
