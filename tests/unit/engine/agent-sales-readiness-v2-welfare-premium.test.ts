/** Agent sales-readiness v2 (24-welfare-premium-farmer): regression coverage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { disposeContaminatedEggs } from '../../../src/farmbench/engine/food-safety.ts';
import {
  herdWelfare,
  WELFARE_BELOW_STANDARD_FLOOR,
  WELFARE_MINIMUM_STANDARD,
  WELFARE_PREMIUM_FLOOR,
  welfarePremiumMultiplier,
} from '../../../src/farmbench/engine/livestock-welfare.ts';
import {
  performSpeciesChore,
  registerSpeciesDetail,
} from '../../../src/farmbench/engine/species-husbandry.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  isKnownToolCode,
  TOOL_RESULT_CODES,
} from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();

type Rec = Record<string, unknown>;

function rec(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

function recList(value: unknown): readonly Rec[] {
  return Array.isArray(value)
    ? value.map((item) => rec(item))
    : ([] as readonly Rec[]);
}

function layerHerd(state: FarmState) {
  const herd = state.livestock.find(
    (candidate) => candidate.speciesId === 'layer',
  );
  if (herd === undefined) throw new Error('missing layer herd');
  return herd;
}

function withEggLot(state: FarmState, extra: Record<string, unknown> = {}) {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-W24-EGGS',
        productId: 'eggs',
        quantity: 240,
        unit: 'egg',
        valueCents: 6400,
        grade: 'A',
        storageQuality: { storedYearIndex: 0, storedDay: 1 },
        origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
        ...extra,
      },
    ],
  };
}

function withMilkLot(state: FarmState) {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-W24-MILK',
        productId: 'milk',
        quantity: 100,
        unit: 'L',
        valueCents: 10000,
        grade: 'B',
        origin: { herdId: 'H-D01', day: 1, yearIndex: 0 },
      },
    ],
  };
}

describe('H-1 below-standard penalty band is steep', () => {
  test('a one-point miss discounts visibly and the curve rises to 1 at the standard', () => {
    expect(welfarePremiumMultiplier(49)).toBe(0.968);
    expect(welfarePremiumMultiplier(43)).toBe(0.953);
    expect(WELFARE_BELOW_STANDARD_FLOOR).toBe(0.85);
    expect(welfarePremiumMultiplier(0)).toBe(0.85);
    expect(welfarePremiumMultiplier(WELFARE_MINIMUM_STANDARD)).toBe(1);
    expect(welfarePremiumMultiplier(WELFARE_PREMIUM_FLOOR)).toBe(1);
    expect(welfarePremiumMultiplier(65)).toBeGreaterThan(1);
    expect(welfarePremiumMultiplier(100)).toBe(1.12);
    let previous = -1;
    for (let score = 0; score <= 100; score += 1) {
      const multiplier = welfarePremiumMultiplier(score);
      expect(multiplier).toBeGreaterThanOrEqual(previous);
      previous = multiplier;
    }
    // The legacy curve paid 0.998 at 49; the corrected band discounts >3%.
    expect(1 - welfarePremiumMultiplier(49)).toBeGreaterThan(0.03);
  });

  test('a below-standard herd settles the discounted multiplier on a product sale', async () => {
    const run = await createRun({ seed: 'w24-low-settle' });
    const baseHerd = layerHerd(run.state);
    const state = {
      ...withEggLot(run.state),
      clock: clockAtTick(19 * 4),
      livestock: [
        {
          ...baseHerd,
          head: 1400,
          healthPct: 40,
          care: {
            recentTasks: [],
            lastFedYearIndex: 0,
            lastFedDay: 1,
            lastWaterCheckYearIndex: 0,
            lastWaterCheckDay: 1,
            lastBeddingYearIndex: 0,
            lastBeddingDay: 1,
          },
        },
      ],
    };
    const result = sellLivestockProduct(
      state,
      { product: 'eggs', quantity: 12 },
      { catalog, seed: 'w24-low-settle' },
    );
    expect(result.code).toBe('OK');
    const data = rec(result.data);
    expect(Number(data['welfareScore'])).toBeLessThan(WELFARE_MINIMUM_STANDARD);
    expect(Number(data['welfareMultiplier'])).toBe(0.946);
    expect(Number(data['revenueCents'])).toBeLessThan(320);
  });
});

describe('M-3 the 50 minimum standard is reachable through care neglect', () => {
  test('a neglected, well-spaced confined layer flock falls below the standard', async () => {
    const run = await createRun({ seed: 'w24-neglect' });
    const baseHerd = layerHerd(run.state);
    const neglected = {
      ...baseHerd,
      head: 60,
      housing: 'confined' as const,
      housingId: undefined,
      healthPct: 0,
      care: {
        recentTasks: [],
        lastFedYearIndex: 0,
        lastFedDay: 1,
        lastWaterCheckYearIndex: 0,
        lastWaterCheckDay: 1,
        lastBeddingYearIndex: 0,
        lastBeddingDay: 1,
      },
    };
    const report = herdWelfare(run.state, neglected, clockAtTick(19 * 4));
    expect(report.spaceScore).toBe(25);
    expect(report.beddingScore).toBe(0);
    expect(report.careScore).toBe(0);
    expect(report.score).toBeLessThan(WELFARE_MINIMUM_STANDARD);
    expect(report.meetsMinimumStandard).toBe(false);
    expect(report.band).not.toBe('acceptable');
    expect(report.premiumMultiplier).toBeLessThan(1);
  });
});

describe('H-2 food-safety refusal codes are registered', () => {
  test('LOT_QUARANTINED, FEED_SAFETY_HOLD, LOT_NOT_CONTAMINATED and LOT_NOT_REFUSED are known', () => {
    for (const code of [
      'LOT_QUARANTINED',
      'FEED_SAFETY_HOLD',
      'LOT_NOT_CONTAMINATED',
      'LOT_NOT_REFUSED',
      'CONTROL_ZONE_BLOCK',
      'RESIDUE_HOLD_ACTIVE',
    ]) {
      expect(TOOL_RESULT_CODES).toContain(code);
      expect(isKnownToolCode(code)).toBe(true);
    }
  });

  test('dispose_contaminated_eggs on a clean lot returns LOT_NOT_CONTAMINATED, not a harness error', async () => {
    const run = await createRun({ seed: 'w24-clean-dispose' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: withEggLot(session.run.state),
    };
    const result = await invokeTool(session, 'dispose_contaminated_eggs', {
      lotId: 'L-W24-EGGS',
    });
    expect(result.code).toBe('LOT_NOT_CONTAMINATED');
    expect(result.code).not.toBe('HARNESS_ERROR');
  });

  test('engine disposeContaminatedEggs refuses a clean lot with the registered code', async () => {
    const run = await createRun({ seed: 'w24-clean-dispose-engine' });
    const state = withEggLot(run.state);
    const result = disposeContaminatedEggs(state, 'L-W24-EGGS', state.clock);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('LOT_NOT_CONTAMINATED');
  });
});

describe('M-1 get_herd_status reports the welfare score and multiplier', () => {
  test('the herd payload carries the same welfare block as the observation', async () => {
    const run = await createRun({ seed: 'w24-herd-welfare' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_herd_status', {
      herdId: 'H-001',
    });
    const herds = recList(rec(status.data)['herds']);
    const welfare = rec(herds[0]?.['welfare']);
    expect(welfare['score']).toBeGreaterThan(0);
    expect(welfare['band']).toBeDefined();
    expect(typeof welfare['meetsMinimumStandard']).toBe('boolean');
    expect(typeof welfare['premiumMultiplier']).toBe('number');
    expect(rec(welfare['components'])).toBeDefined();
    expect(Array.isArray(welfare['issues'])).toBe(true);
    const observation = await invokeTool(session, 'get_observation', {});
    const observed = rec(
      recList(rec(observation.data)['herds'])[0]?.['welfare'],
    );
    expect(welfare['score']).toBe(observed['score']);
    expect(welfare['premiumMultiplier']).toBe(observed['premiumMultiplier']);
  });
});

describe('L-1 saleable lots carry the welfare-adjusted quote', () => {
  test('an egg lot publishes welfareMultiplier and the welfare-adjusted quote', async () => {
    const run = await createRun({ seed: 'w24-sales-eggs' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: withEggLot(session.run.state),
    };
    const observation = await invokeTool(session, 'get_observation', {});
    const lots = recList(rec(rec(observation.data)['sales'])['saleableLots']);
    const eggLot = lots.find((lot) => lot['lotId'] === 'L-W24-EGGS');
    expect(eggLot).toBeDefined();
    expect(typeof eggLot?.['welfareMultiplier']).toBe('number');
    expect(typeof eggLot?.['welfareAdjustedQuoteCentsPerUnit']).toBe('number');
    expect(eggLot?.['welfareAdjustedQuoteCentsPerUnit']).toBe(
      eggLot?.['netQuoteCentsPerUnit'],
    );
  });

  test('a milk lot publishes the welfare multiplier next to the base quote', async () => {
    const run = await createRun({ seed: 'w24-sales-milk' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: withMilkLot(session.run.state),
    };
    const observation = await invokeTool(session, 'get_observation', {});
    const lots = recList(rec(rec(observation.data)['sales'])['saleableLots']);
    const milkLot = lots.find((lot) => lot['lotId'] === 'L-W24-MILK');
    expect(milkLot).toBeDefined();
    expect(typeof milkLot?.['welfareMultiplier']).toBe('number');
    expect(typeof milkLot?.['welfareAdjustedQuoteCentsPerUnit']).toBe('number');
  });
});

describe('L-2 the certification premium is distinct from the score premium', () => {
  test('welfareCertification publishes both premiums separately', async () => {
    const run = await createRun({ seed: 'w24-cert-premium' });
    const session = createSession(run);
    const observation = await invokeTool(session, 'get_observation', {});
    const card = rec(rec(observation.data)['welfareCertification']);
    expect(card['certificationId']).toBeDefined();
    expect(card['certificationPremiumPct']).toBe(8);
    expect(card['premiumPct']).toBe(8);
    expect(card['welfareScorePremiumMaxPct']).toBe(12);
    expect(card['minimumStandard']).toBe(50);
    expect(card['premiumFloor']).toBe(60);
  });
});

describe('L-3 caller premium arguments are echoed as ignored', () => {
  test('premiumPct, eggPremiumPct and welfarePremiumPct are reported as ignored', async () => {
    const run = await createRun({ seed: 'w24-caller-premium' });
    const state = withEggLot(run.state);
    const result = sellLivestockProduct(
      state,
      {
        product: 'eggs',
        quantity: 12,
        premiumPct: 99,
        eggPremiumPct: 99,
        welfarePremiumPct: 99,
      },
      { catalog, seed: 'w24-caller-premium' },
    );
    expect(result.code).toBe('OK');
    const ignored = rec(result.data)['ignoredCallerArgs'];
    expect(Array.isArray(ignored)).toBe(true);
    expect(ignored).toContain('premiumPct');
    expect(ignored).toContain('eggPremiumPct');
    expect(ignored).toContain('welfarePremiumPct');
  });
});

describe('L-4 the transport welfare rejection uses a distinct code', () => {
  test('DELIVERY_TRANSPORT_WELFARE_REJECTED is registered', () => {
    expect(TOOL_RESULT_CODES).toContain('DELIVERY_TRANSPORT_WELFARE_REJECTED');
    expect(isKnownToolCode('DELIVERY_TRANSPORT_WELFARE_REJECTED')).toBe(true);
  });

  test('a poor transport condition rejects with the transport-specific code', async () => {
    const run = await createRun({ seed: 'w24-transport-reject' });
    const session = createSession(run);
    const result = await invokeTool(session, 'send_to_processing', {
      herdId: 'H-001',
      headCount: 1,
      transportCondition: 'poor',
    });
    expect(result.code).toBe('DELIVERY_TRANSPORT_WELFARE_REJECTED');
  });
});

describe('L-5 feed names the enabling tool when the ration lot is missing', () => {
  test('INSUFFICIENT_INVENTORY carries enablingTool order_input', async () => {
    const run = await createRun({ seed: 'w24-feed-missing' });
    const session = createSession(run);
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'feed',
      herdId: 'H-001',
      inventoryLotId: 'NO-SUCH-LOT',
      quantityKg: 10,
    });
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    expect(rec(result.data)['enablingTool']).toBe('order_input');
  });
});

describe('M-4 collect_eggs works on an unregistered layer flock', () => {
  test('perform_species_chore collect_eggs books a saleable lot without a poultry cycle', async () => {
    const run = await createRun({ seed: 'w24-chore-collect' });
    let state = run.state;
    const herd = layerHerd(state);
    state = {
      ...state,
      livestock: state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, productUnits: 240 }
          : candidate,
      ),
    };
    const registered = registerSpeciesDetail(state, herd.id);
    if (!registered.ok) throw new Error(registered.code);
    const chore = performSpeciesChore(
      registered.state,
      herd.id,
      'collect_eggs',
      registered.state.clock,
    );
    expect(chore.ok).toBe(true);
    if (chore.ok) {
      const lots = chore.state.inventory.filter(
        (lot) => lot.productId === 'eggs',
      );
      expect(lots.length).toBeGreaterThan(0);
      expect(lots.some((lot) => lot.id.startsWith('EGG-CHORE-'))).toBe(true);
    }
  });
});
