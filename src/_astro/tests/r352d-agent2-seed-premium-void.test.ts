/** Round-352d agent-2 sweep: a purity breach clearly voids the seed ticket premium estimate. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SeedProductionCard } from '../src/components/game/seed-production-card.tsx';
import type { GameActionView } from '../src/game/types.ts';

function context(purityBreaches: number): TurnContext {
  return {
    session: { day: 10, yearIndex: 0, horizonDays: 365, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    weather: { today: null, days: [] },
    fields: [],
    herds: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    alerts: [],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks: {
      seed: {
        lots: [
          {
            lotId: 'SEED-LOT-7',
            productId: 'soybean-seed',
            quantity: 12,
            unit: 'bag',
            valueCents: 40_000,
            seedLotKey: 'soybean-seed:0',
            contaminationKind: 'none',
            contaminationSharePct: 0,
            refugeRequiredPct: 0.2,
            traitLicensed: true,
            savedSeed: false,
            stewardshipBlocked: false,
            fineCents: 0,
          },
        ],
        tickets: [
          {
            contractId: 'SEED-CONTRACT-3',
            programmeId: 'certified-seed',
            status: 'active',
            unit: 'bu',
            premiumCentsPerBu: 200,
            settledLots: 0,
            enablingTool: 'sign_seed_contract',
          },
        ],
        savedSeedHolds: 0,
        purityBreaches,
        fineCents: 0,
        enablingTool: 'manage_seed_production',
        unpublished: [],
      },
    },
  } as unknown as TurnContext;
}

function text(purityBreaches: number): string {
  const html = renderToStaticMarkup(
    createElement(SeedProductionCard, {
      context: context(purityBreaches),
      actions: [] as GameActionView[],
      onOpenAction: () => undefined,
    }),
  );
  const window = new Window();
  window.document.body.innerHTML = html;
  return window.document.body.textContent ?? '';
}

describe('seed ticket premium void on a breach', () => {
  test('shows the premium estimate when no breach is on file', () => {
    const rendered = text(0);
    expect(rendered).toContain('Premium $2.00/bu over the grain bid');
    expect(rendered).toContain('stays an estimate');
  });

  test('voids the premium estimate when a purity breach is on file', () => {
    const rendered = text(1);
    expect(rendered).toContain(
      'Premium void while a purity breach is on file',
    );
    expect(rendered).toContain('voids the premium line');
    expect(rendered).not.toContain('Premium $2.00/bu over the grain bid');
  });
});
