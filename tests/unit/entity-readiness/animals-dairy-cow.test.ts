import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import {
  CALIBRATED_DAIRY,
  CALIBRATED_DISEASE_RESPONSE,
  calibratedPeakYieldKg,
} from '../../../src/farmbench/engine/calibrated-livestock.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
} from '../../../src/farmbench/engine/care.ts';
import { milkComponentPricing } from '../../../src/farmbench/engine/dairy-operations.ts';
import { cullClassForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { divergentHerdCapacitySpecies } from '../../../src/farmbench/engine/livestock-constants.ts';
import {
  dairyMilkEpdReferenceLb,
  dairyPeakYieldKgForHerd,
} from '../../../src/farmbench/engine/livestock-genetics.ts';
import { herdDiscipline } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  applyDairyHpaiMilkHold,
  dairyHpaiMilkHoldTicks,
  milkHoldStatus,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  buyLivestock,
  HERD_CAPACITY_CAPS,
  sellLivestockProduct,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  exportToolSchemas,
  findTool,
  providerVisibleTools,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-dairy-cow]]
const catalog = await loadCatalogBundle();

function starter(): FarmState {
  return buildStartingState(catalog);
}

const PARLOR = {
  machineId: 'M-PARLOR',
  equipmentId: 'milking_parlor',
  condition: 100,
  engineHours: null,
  resaleValueCents: 0,
};

function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 1_000,
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

function withDairy(
  overrides: Partial<HerdState> = {},
  base: FarmState = starter(),
): FarmState {
  return {
    ...base,
    machinery: {
      machines: [...base.machinery.machines, { ...PARLOR }],
    },
    livestock: [...base.livestock, dairyHerd(overrides)],
  };
}

function props(name: string): Record<string, unknown> {
  const schema = exportToolSchemas().find((entry) => entry.name === name);
  if (schema === undefined) throw new Error(`missing schema ${name}`);
  return (schema.inputSchema['properties'] ?? {}) as Record<string, unknown>;
}

describe('DC-01 genetics merit reaches lactation', () => {
  test('positive: above-reference EPD raises peak yield and purchase persists catalog EPDs', () => {
    const base = calibratedPeakYieldKg();
    const records = [
      {
        id: 'g1',
        herdId: 'H-D01',
        speciesId: 'dairy_cow',
        role: 'replacement' as const,
        status: 'active' as const,
        epds: { milk_lb: 2_000 },
      },
    ];
    const boosted = dairyPeakYieldKgForHerd({ records, basePeakYieldKg: base });
    expect(boosted).toBeGreaterThan(base);
    expect(boosted).toBeCloseTo(base * (1 + 0.1 * (2000 / 1050 - 1)), 3);
    expect(dairyMilkEpdReferenceLb(catalog.genetics)).toBe(1050);

    const bought = buyLivestock(
      starter(),
      { speciesId: 'dairy_cow', head: 6 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const rows = (bought.state.genetics?.records ?? []).filter(
      (row) => row.speciesId === 'dairy_cow' && row.status === 'active',
    );
    expect(rows.length).toBe(6);
    expect(rows[0]?.epds?.['milk_lb']).toBe(900);
  });

  test('negative: no active dairy EPDs keep the fixed peak; forged caller EPDs cannot move recommendations', () => {
    const base = calibratedPeakYieldKg();
    expect(
      dairyPeakYieldKgForHerd({ records: [], basePeakYieldKg: base }),
    ).toBe(base);
    expect(
      dairyPeakYieldKgForHerd({
        records: [
          {
            id: 'g2',
            herdId: 'H-D01',
            speciesId: 'beef_cow_calf',
            role: 'replacement',
            status: 'active',
            epds: { milk_lb: 9_999 },
          },
        ],
        basePeakYieldKg: base,
      }),
    ).toBe(base);

    const state = withDairy(
      {},
      {
        ...starter(),
        genetics: {
          records: [
            {
              id: 'sire-dairy-001',
              herdId: 'H-D01',
              speciesId: 'dairy_cow',
              role: 'sire',
              status: 'active',
              epds: { milk_lb: 1200 },
            },
            {
              id: 'dam-dairy-001',
              herdId: 'H-D01',
              speciesId: 'dairy_cow',
              role: 'dam',
              status: 'active',
              epds: { milk_lb: 900 },
            },
          ],
        },
      },
    );
    const forgedHigh = manageLivestock(
      state,
      {
        action: 'genetics',
        herdId: 'H-D01',
        sires: [{ id: 'sire-dairy-001', epds: { milk_lb: 99_999 } }],
        dams: [{ id: 'dam-dairy-001', epds: { milk_lb: 1 } }],
      },
      { catalog },
    );
    const forgedLow = manageLivestock(
      state,
      {
        action: 'genetics',
        herdId: 'H-D01',
        sires: [{ id: 'sire-dairy-001', epds: { milk_lb: 1 } }],
        dams: [{ id: 'dam-dairy-001', epds: { milk_lb: 99_999 } }],
      },
      { catalog },
    );
    expect(forgedHigh.code).toBe('OK');
    expect(forgedHigh.data).toEqual(forgedLow.data);
  });
});

describe('DC-02 dairy chores bind crew and charge wages', () => {
  test('positive: milking/tank_check/breeding are published chores with hours and a wage account', () => {
    for (const task of ['milking', 'tank_check', 'breeding'] as const) {
      expect(CARE_TASK_SPECS[task].hours).toBeGreaterThan(0);
      expect(CARE_TASK_SPECS[task].wageAccount).toBe('wages');
      expect(CARE_EXPENSE_ACCOUNTS[task]).toBe('wages');
    }
    const tool = findTool('husbandry_task');
    expect(tool).toBeDefined();
    const result = tool?.invoke(
      withDairy(),
      { task: 'milking', herdId: 'H-D01' },
      { catalog },
    );
    expect(result?.code).toBe('OK');
    expect(
      (result?.data as { laborHours?: number } | undefined)?.laborHours,
    ).toBe(CARE_TASK_SPECS.milking.hours);
  });

  test('negative: an unrecognized chore is rejected rather than silently recorded', () => {
    const tool = findTool('husbandry_task');
    const result = tool?.invoke(
      withDairy(),
      { task: 'not_a_chore', herdId: 'H-D01' },
      { catalog },
    );
    expect(result?.code).toBe('VALIDATION_ERROR');
  });
});

describe('DC-03 positive antibiotic screen rejects milk', () => {
  test('positive: screen writer makes collect and sale reject with no saleable lot', () => {
    const priced = milkComponentPricing({
      fatPct: 4,
      proteinPct: 3.2,
      scc: 100,
      antibioticScreenPositive: true,
    });
    expect(priced.rejected).toBe(true);
    expect(priced.netMultiplier).toBe(0);

    const collected = manageLivestock(
      withDairy(),
      { action: 'collect', product: 'milk', herdId: 'H-D01' },
      { catalog },
    );
    expect(collected.code).toBe('OK');
    const lotId = (collected.data as { lotId: string }).lotId;
    const screened = manageLivestock(
      collected.state,
      { action: 'milk_screen', herdId: 'H-D01', result: 'positive' },
      { catalog },
    );
    expect(screened.code).toBe('OK');
    expect((screened.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'result',
    );
    const held: FarmState = {
      ...screened.state,
      livestock: screened.state.livestock.map((herd) =>
        herd.id === 'H-D01'
          ? { ...herd, antibioticScreenPositive: true }
          : herd,
      ),
    };
    const blockedCollect = manageLivestock(
      held,
      {
        action: 'collect',
        product: 'milk',
        herdId: 'H-D01',
        antibioticScreenPositive: false,
      },
      { catalog },
    );
    expect(blockedCollect.code).toBe('ANTIBIOTIC_SCREEN_POSITIVE');
    expect(blockedCollect.state).toBe(held);
    const blockedSale = sellLivestockProduct(
      held,
      { product: 'milk', quantity: 1, antibioticScreenPositive: false },
      { catalog },
    );
    expect(blockedSale.code).toBe('ANTIBIOTIC_SCREEN_POSITIVE');
    expect(blockedSale.state.inventory.some((lot) => lot.id === lotId)).toBe(
      true,
    );
  });

  test('negative: a negative screen leaves settlement unchanged', () => {
    const negative = milkComponentPricing({
      fatPct: 4,
      proteinPct: 3.2,
      scc: 100,
      antibioticScreenPositive: false,
    });
    expect(negative.rejected).toBe(false);
    expect(negative.netMultiplier).toBeGreaterThan(0);
    const collected = manageLivestock(
      withDairy(),
      { action: 'collect', product: 'milk', herdId: 'H-D01' },
      { catalog },
    );
    const cleared = manageLivestock(
      collected.state,
      { action: 'milk_screen', herdId: 'H-D01', result: 'negative' },
      { catalog },
    );
    expect(cleared.code).toBe('OK');
    const sale = sellLivestockProduct(
      cleared.state,
      { product: 'milk', quantity: 1 },
      { catalog },
    );
    expect(sale.code).toBe('OK');
  });
});

describe('DC-04 dairy HPAI milk hold is wired', () => {
  test('positive: 56-tick hold gates milk but not the cow standstill, then clears', () => {
    expect(dairyHpaiMilkHoldTicks()).toBe(
      CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays * PHASES_PER_DAY,
    );
    const held = applyDairyHpaiMilkHold(dairyHerd(), 100);
    expect(held.milkHoldUntilTick).toBe(156);
    expect(milkHoldStatus(held, 100).active).toBe(true);
    expect(milkHoldStatus(held, 156).active).toBe(false);

    const collected = manageLivestock(
      withDairy(),
      { action: 'collect', product: 'milk', herdId: 'H-D01' },
      { catalog },
    );
    expect(collected.code).toBe('OK');
    const heldState: FarmState = {
      ...collected.state,
      livestock: collected.state.livestock.map((herd) =>
        herd.id === 'H-D01'
          ? applyDairyHpaiMilkHold(
              {
                ...herd,
                disease: {
                  pathogen: 'high_path_ai',
                  severity: 1,
                  daysRemaining: 30,
                  quarantined: true,
                },
              },
              collected.state.clock.ticks,
            )
          : herd,
      ),
    };
    const blocked = manageLivestock(
      heldState,
      { action: 'collect', product: 'milk', herdId: 'H-D01', milkHoldDays: 1 },
      { catalog },
    );
    expect(blocked.code).toBe('MILK_HOLD');
    expect((blocked.data as { remainingTicks: number }).remainingTicks).toBe(
      56,
    );
    const blockedSale = sellLivestockProduct(
      heldState,
      { product: 'milk', quantity: 1 },
      { catalog },
    );
    expect(blockedSale.code).toBe('MILK_HOLD');
  });

  test('negative: non-dairy herds have no milk hold', () => {
    const cow = applyDairyHpaiMilkHold(
      { ...dairyHerd(), speciesId: 'beef_cow_calf' },
      0,
    );
    expect(cow.milkHoldUntilTick).toBeUndefined();
    expect(milkHoldStatus(dairyHerd(), 0).active).toBe(false);
  });
});

describe('DC-05 incomplete TMR cuts dairy health as well as yield', () => {
  const input = {
    seed: 'shelter-test',
    day: 60,
    yearIndex: 0,
    phase: 'night' as const,
    night: true,
    clockOrdinal: 60,
  };

  test('positive: hay+silage only drops yield and health, naming missing lines', () => {
    const incomplete = herdDiscipline(
      dairyHerd({
        shelterKind: 'barn',
        feedLot: {
          components: ['hay', 'silage'],
          rationId: 'tmr-ration',
          lastRationChangeYearIndex: -1,
          lastRationChangeDay: -1,
        },
      }),
      input,
    );
    expect(incomplete.yieldMultiplier).toBeLessThan(1);
    expect(incomplete.healthPenalty).toBeGreaterThan(0);
    expect(incomplete.notices.join(' ')).toContain('incomplete TMR');
    expect(incomplete.notices.join(' ')).toContain('cattle-grain');
  });

  test('negative: a complete four-component TMR leaves health and yield intact', () => {
    const complete = herdDiscipline(
      dairyHerd({
        shelterKind: 'barn',
        feedLot: {
          components: ['hay', 'silage', 'cattle-grain', 'mineral-mix'],
          rationId: 'tmr-ration',
          lastRationChangeYearIndex: -1,
          lastRationChangeDay: -1,
        },
      }),
      input,
    );
    expect(complete.healthPenalty).toBe(0);
    expect(complete.yieldMultiplier).toBe(1);
  });
});

describe('DC-07 standing shelter recovers dairy heat intake', () => {
  const hot = {
    seed: 'shelter-test',
    day: 123,
    yearIndex: 0,
    phase: 'night' as const,
    night: true,
    clockOrdinal: 123,
  };

  test('positive: a barn herd keeps more intake than an open herd at 37 C', () => {
    const base = dairyHerd({ feedReserveKg: 500 });
    const open = herdDiscipline({ ...base, shelterKind: 'open' }, hot);
    const barn = herdDiscipline({ ...base, shelterKind: 'barn' }, hot);
    expect(open.yieldMultiplier).toBeLessThan(1);
    expect(barn.yieldMultiplier).toBeGreaterThan(open.yieldMultiplier);
  });

  test('negative: an unknown shelter kind does not throw and grants no relief', () => {
    const unknown = herdDiscipline(
      {
        ...dairyHerd(),
        shelterKind: 'unknown' as NonNullable<HerdState['shelterKind']>,
      },
      hot,
    );
    expect(Number.isFinite(unknown.yieldMultiplier)).toBe(true);
    expect(unknown.yieldMultiplier).toBeLessThan(1);
  });
});

describe('DC-06 housing selection and dairy minimum are enforceable', () => {
  test('positive: a 6-head dairy purchase binds housingId and passes validation', () => {
    expect(props('buy_livestock')['housingId']).toBeDefined();
    const state: FarmState = {
      ...starter(),
      housings: [
        {
          id: 'FREESTALL',
          kind: 'freestall',
          capacityHead: 40,
          condition: 100,
        },
      ],
    };
    const bought = buyLivestock(
      state,
      { speciesId: 'dairy_cow', head: 6, housingId: 'FREESTALL' },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    expect(
      bought.state.livestock.find((herd) => herd.speciesId === 'dairy_cow')
        ?.housingId,
    ).toBe('FREESTALL');
  });

  test('negative: 5 and 41 head are rejected with no ledger entry', () => {
    const before = starter();
    const tooFew = buyLivestock(
      before,
      { speciesId: 'dairy_cow', head: 5 },
      { catalog },
    );
    expect(tooFew.code).toBe('BATCH_BELOW_MINIMUM');
    expect(tooFew.state.ledger.postings.length).toBe(
      before.ledger.postings.length,
    );
    const tooMany = buyLivestock(
      before,
      { speciesId: 'dairy_cow', head: 41 },
      { catalog },
    );
    expect(tooMany.code).toBe('HOUSING_CAP_EXCEEDED');
    expect(tooMany.state.ledger.postings.length).toBe(
      before.ledger.postings.length,
    );
  });
});

describe('DC-09 get_livestock_guide exists as a provider-visible read', () => {
  test('positive: the guide projects cycle, TMR and prerequisites before buying', () => {
    const tool = findTool('get_livestock_guide');
    expect(tool).toBeDefined();
    expect(tool?.readOnly).toBe(true);
    expect(
      providerVisibleTools().some(
        (entry) => entry.name === 'get_livestock_guide',
      ),
    ).toBe(true);
    const result = tool?.invoke(starter(), {}, { catalog });
    expect(result?.code).toBe('OK');
    const data = result?.data as {
      ration: { tmrComponents: readonly string[] };
      cycle: { dryOffDay: number };
      canonicalReads: readonly string[];
    };
    expect(data.ration.tmrComponents).toContain('cattle-grain');
    expect(data.cycle.dryOffDay).toBe(
      CALIBRATED_DAIRY.lactationDays - CALIBRATED_DAIRY.dryPeriodDays,
    );
    expect(data.canonicalReads).toContain('get_herd_status');
  });

  test('negative: no duplicate guide registration exists', () => {
    expect(
      providerVisibleTools().filter(
        (entry) => entry.name === 'get_livestock_guide',
      ).length,
    ).toBe(1);
  });
});

describe('DC-10 cull class is an advisory, not a gate', () => {
  test('positive: culling publishes the state-derived class', () => {
    const tool = findTool('cull_livestock');
    expect(tool).toBeDefined();
    const result = tool?.invoke(
      withDairy(),
      { herdId: 'H-D01', headCount: 1 },
      { catalog },
    );
    expect(result?.code).toBe('OK');
    const data = result?.data as {
      cullClass?: string;
      cullClassReason?: string;
    };
    expect(typeof data.cullClass).toBe('string');
    expect(typeof data.cullClassReason).toBe('string');
  });

  test('negative: the advisory does not change the sale gate outcome', () => {
    const healthy = findTool('cull_livestock')?.invoke(
      withDairy(),
      { herdId: 'H-D01', headCount: 1 },
      { catalog },
    );
    const warned = findTool('cull_livestock')?.invoke(
      withDairy({ healthPct: 30, conditionScore: 2 }),
      { herdId: 'H-D01', headCount: 1 },
      { catalog },
    );
    expect(healthy?.code).toBe('OK');
    expect(warned?.code).toBe('OK');
  });
});

describe('DC-04 / DC-05 dairy cull integrity', () => {
  test('same-day partial culls receive distinct genetics ids', () => {
    const cull = findTool('cull_livestock');
    if (cull === undefined) throw new Error('missing cull_livestock tool');
    const first = cull.invoke(withDairy(), {
      herdId: 'H-D01',
      headCount: 1,
    });
    expect(first.code).toBe('OK');
    const second = cull.invoke(first.state, {
      herdId: 'H-D01',
      headCount: 1,
    });
    expect(second.code).toBe('OK');
    const ids = (second.state.genetics?.records ?? [])
      .filter(
        (record) => record.herdId === 'H-D01' && record.status === 'culled',
      )
      .map((record) => record.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  test('SCC uses herd units and a non-lactating cow is not low-yield', () => {
    const highScc = cullClassForHerd(
      dairyHerd({ scc: 400, lactationDay: 150 }),
    );
    expect(highScc.cullClass).toBe('dairy_cow');
    expect(highScc.reason).toContain('400000 cells/mL');

    const notLactating = cullClassForHerd(
      dairyHerd({ scc: 100, lactationDay: 0 }),
    );
    expect(notLactating.cullClass).toBe('prime');
  });
});

describe('DC-11 duplicated housing caps stay in sync', () => {
  test('positive: the two buy/tick cap maps agree for every species', () => {
    expect(divergentHerdCapacitySpecies(HERD_CAPACITY_CAPS)).toEqual([]);
    expect(
      divergentHerdCapacitySpecies({ ...HERD_CAPACITY_CAPS, dairy_cow: 41 }),
    ).toEqual(['dairy_cow']);
  });
});

describe('DC-12 milk grade and components persist on the lot', () => {
  test('positive: lot truth settles premium even after herd SCC spikes', () => {
    const collected = manageLivestock(
      withDairy({ lactationDay: 60, scc: 50 }),
      { action: 'collect', product: 'milk', herdId: 'H-D01' },
      { catalog },
    );
    expect(collected.code).toBe('OK');
    const lot = collected.state.inventory.find(
      (entry) => entry.id === (collected.data as { lotId: string }).lotId,
    );
    expect(lot?.milkFatPct).toBeGreaterThan(0);
    expect(typeof lot?.netPriceMultiplier).toBe('number');
    expect(typeof lot?.grade).toBe('string');

    const spiked: FarmState = {
      ...collected.state,
      livestock: collected.state.livestock.map((herd) =>
        herd.id === 'H-D01' ? { ...herd, scc: 800 } : herd,
      ),
    };
    const sold = sellLivestockProduct(
      spiked,
      { product: 'milk', quantity: 1 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      milkGrade: string;
      milkNetPriceMultiplier: number;
    };
    expect(data.milkGrade).toBe(lot!.grade as string);
    expect(data.milkNetPriceMultiplier).toBe(lot!.netPriceMultiplier as number);
  });

  test('negative: a caller grade/fat label cannot upgrade a lot', () => {
    const collected = manageLivestock(
      withDairy({ lactationDay: 250, scc: 300 }),
      { action: 'collect', product: 'milk', herdId: 'H-D01' },
      { catalog },
    );
    expect(collected.code).toBe('OK');
    const lot = collected.state.inventory.find(
      (entry) => entry.id === (collected.data as { lotId: string }).lotId,
    );
    const sold = sellLivestockProduct(
      collected.state,
      {
        product: 'milk',
        quantity: 1,
        grade: 'premium',
        milkFatPct: 9,
        milkProteinPct: 9,
      },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    const data = sold.data as { milkGrade: string; milkFatPct: number };
    expect(data.milkGrade).toBe(lot!.grade as string);
    expect(data.milkFatPct).toBe(lot!.milkFatPct as number);
  });
});
