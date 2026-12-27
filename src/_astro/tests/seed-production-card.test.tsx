import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SeedProductionCard } from '../src/components/game/seed-production-card.tsx';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#seed-production-card]]
function context(desks: Record<string, unknown> = {}): TurnContext {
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
    ...({} as Record<string, unknown>),
  } as unknown as TurnContext;
}

const SEED = {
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

function render(props: Parameters<typeof SeedProductionCard>[0]): Window {
  const markup = renderToStaticMarkup(
    createElement(SeedProductionCard, props),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

describe('seed production card', () => {
  test('resolves product, field and contract ids to names, keeping ids in titles', () => {
    const base = context({ seed: SEED });
    const withCatalog = {
      ...base,
      products: [{ productId: 'soybean-seed', name: 'Soybean Seed' }],
    } as unknown as TurnContext;
    const window = render({
      context: withCatalog,
      actions: [] as GameActionView[],
      onOpenAction: () => undefined,
    });
    const html = window.document.body.innerHTML;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Soybean Seed');
    expect(text).toContain('Pioneer P42');
    expect(text).toContain('Field F-9');
    expect(text).toContain('certified-seed');
    expect(text).not.toContain('font-mono');
    expect(html).toContain('title="SEED-LOT-7"');
    expect(html).toContain('title="F-9"');
    expect(html).toContain('title="SEED-CONTRACT-3"');
  });

  test('keeps an unavailable action visible with its reason as text', () => {
    const window = render({
      context: context({ seed: SEED }),
      actions: [
        {
          id: 'settle-specialty',
          toolName: 'settle_specialty_contract',
          label: 'Sell lot',
          description: 'Sell a seed lot',
          available: false,
          reason: 'Harvest must finish first.',
        } as unknown as GameActionView,
      ],
      onOpenAction: () => undefined,
    });
    const html = window.document.body.innerHTML;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Sell lot');
    expect(text).toContain('Harvest must finish first.');
    expect(html).toContain('disabled');
  });
});
