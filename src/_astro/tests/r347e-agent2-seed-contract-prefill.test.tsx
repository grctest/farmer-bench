/** Round-347e agent-2 sweep: the seed Sell lot button picks up the lot's seed contract id. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  SeedProductionCard,
  seedContractForLot,
} from '../src/components/game/seed-production-card.tsx';
import type { GameActionView } from '../src/game/types.ts';

function context(desks: Record<string, unknown>): TurnContext {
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
    desks,
  } as unknown as TurnContext;
}

const SEED_DESK = {
  lots: [
    {
      lotId: 'SEED-LOT-7',
      productId: 'soybean-seed',
      quantity: 12,
      unit: 'bag',
      valueCents: 40_000,
      seedLotKey: 'soybean-seed:0',
      variety: 'Pioneer P42',
      approvedSkuId: 'SKU-42',
      skuApproved: true,
      contaminationKind: 'none',
      contaminationSharePct: 0,
      refugeRequiredPct: 0.2,
      traitLicensed: true,
      savedSeed: false,
      stewardshipBlocked: false,
      fineCents: 0,
      fieldId: 'F-9',
      programmeId: 'certified-seed',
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
  purityBreaches: 0,
  fineCents: 0,
  enablingTool: 'manage_seed_production',
  unpublished: [],
};

const sellAction = {
  id: 'settle-specialty',
  toolName: 'settle_specialty_contract',
  label: 'Deliver a specialty contract',
  description: 'Deliver stored product against a specialty contract.',
  available: true,
  propertyKeys: ['contract_id', 'lot_id'],
} as unknown as GameActionView;

describe('seed contract prefill', () => {
  test('resolves the active contract for a lot programme', () => {
    expect(
      seedContractForLot({ programmeId: 'certified-seed' }, [
        {
          contractId: 'OLD',
          programmeId: 'certified-seed',
          status: 'cancelled',
        },
        {
          contractId: 'SEED-CONTRACT-3',
          programmeId: 'certified-seed',
          status: 'active',
        },
      ]),
    ).toBe('SEED-CONTRACT-3');
    expect(seedContractForLot({}, [])).toBeUndefined();
  });

  test('names the contract on the Sell lot button', () => {
    const html = renderToStaticMarkup(
      createElement(SeedProductionCard, {
        context: context({ seed: SEED_DESK }),
        actions: [sellAction],
        onOpenAction: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = html;
    expect(window.document.body.textContent).toContain(
      'Sell lot · SEED-CONTRACT-3',
    );
  });
});
