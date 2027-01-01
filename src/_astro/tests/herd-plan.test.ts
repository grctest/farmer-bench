import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  cullQuote,
  DEFAULT_DAILY_FEED_KG_PER_HEAD,
  DEFAULT_DAILY_WATER_L_PER_HEAD,
  eggLayReadout,
  flockReadout,
  flyRiskBandWord,
  type HerdSnapshot,
  herdAlerts,
  herdCareRows,
  herdConditionBand,
  herdLifecycle,
  herdReserveMeters,
  herdSections,
  herdTabsFor,
  isSaleAction,
  milkHoldReadout,
  milkReadout,
  mineralReadout,
  nutritionReadout,
  poultryBatchTimeline,
  productionCard,
  rationLines,
  rationReadout,
  rationSummary,
  reproTimeline,
  saleBlock,
  saleGate,
  speciesHeaderFacts,
  speciesModule,
  speciesSellable,
  standstillReadout,
  treatmentClocks,
  welfareReadout,
  withdrawalClocks,
  woolReadout,
} from '../src/game/herd-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#herd-plan]]
function herd(overrides: Partial<HerdSnapshot> = {}): HerdSnapshot {
  return { id: 'H-1', flags: [], ...overrides };
}

function record(overrides: Partial<EntityRecordView>): EntityRecordView {
  return { kind: 'lot', id: 'L-1', ...overrides };
}

describe('herd sections', () => {
  test('groups reported values into health, feed, reproduction, production and housing', () => {
    const sections = herdSections(
      herd({
        head: 40,
        healthPct: 82,
        flags: ['pregnant'],
        withdrawalDays: 4,
        feedReserveKg: 120,
        waterReserveL: 300,
        breeding: { status: 'bred', daysBred: 30 },
        calvingDue: { dueDay: 250 },
        lactationDay: 90,
        productUnits: 12,
        avgWeightKg: 520,
        housingId: 'B-1',
      }),
      [{ id: 'B-1', capacityHead: 50 }],
    );
    expect(sections.map((section) => section.title)).toEqual([
      'Health',
      'Feed & water',
      'Reproduction',
      'Production',
      'Housing',
    ]);
    const labels = (id: string) =>
      sections
        .find((section) => section.id === id)
        ?.rows.map((row) => row.label);
    expect(labels('health')).toEqual(['Health', 'Flags', 'Withdrawal Days']);
    expect(labels('feed')).toEqual(['Feed reserve', 'Water reserve']);
    expect(labels('reproduction')).toEqual([
      'Breeding',
      'Calving due',
      'Lactation day',
    ]);
    expect(labels('production')).toEqual([
      'Product units',
      'Avg weight',
      'Lactation day',
    ]);
    expect(
      sections.find((section) => section.id === 'housing')?.rows[0]?.value,
    ).toContain('40/50 head');
    expect(
      sections.find((section) => section.id === 'feed')?.rows[0]?.value,
    ).toBe('120 kg');
  });

  test('keeps sections but leaves rows empty when nothing is reported', () => {
    const sections = herdSections(herd({ id: 'H-2' }), []);
    expect(sections).toHaveLength(5);
    expect(sections.every((section) => section.rows.length === 0)).toBe(true);
  });
});

describe('reproduction timeline', () => {
  test('is empty when breeding, calving and lactation are absent', () => {
    expect(reproTimeline(herd())).toEqual([]);
  });

  test('reports breeding, calving due and lactation day', () => {
    const entries = reproTimeline(
      herd({
        breeding: { status: 'bred', daysBred: 20 },
        calvingDue: { dueDay: 100 },
        lactationDay: 10,
      }),
      95,
    );
    expect(entries).toEqual([
      { label: 'Bred', day: 20 },
      { label: 'Calving due', day: 100, daysLeft: 5 },
      { label: 'Lactation day', day: 10 },
    ]);
  });
});

describe('withdrawal clocks', () => {
  test('lists numeric day fields and never turns tick ordinals into days', () => {
    const clocks = withdrawalClocks(
      herd({
        withdrawalDays: 5,
        withdrawal: { ticksRemaining: 8, blocked: true },
        treatments: [{ withdrawalTicksRemaining: 3 }],
      }),
    );
    expect(clocks).toEqual([{ label: 'Withdrawal Days', days: 5 }]);
  });

  test('omits non-numeric withdrawal fields', () => {
    expect(withdrawalClocks(herd({ withdrawal: { blocked: true } }))).toEqual(
      [],
    );
  });
});

describe('production card', () => {
  test('formats only the values the herd reports', () => {
    expect(productionCard(herd({ productUnits: 4, avgWeightKg: 510 }))).toEqual(
      { productUnits: '4 unit(s)', avgWeightKg: '510 kg/head' },
    );
    expect(productionCard(herd())).toEqual({});
  });
});

describe('reserve meters', () => {
  test('uses engine-published days when the observation carries them', () => {
    const meters = herdReserveMeters(
      herd({
        head: 10,
        feedReserveKg: 40,
        waterReserveL: 90,
        nutrition: { feedDaysRemaining: 8, waterDaysRemaining: 3 },
      }),
    );
    expect(
      meters.map((meter) => [meter.id, meter.days, meter.estimated]),
    ).toEqual([
      ['feed', 8, false],
      ['water', 3, false],
    ]);
    expect(meters[0]?.note).toContain('Reported');
  });

  test('estimates days from the documented default draw and labels it', () => {
    const meters = herdReserveMeters(herd({ head: 4, feedReserveKg: 20 }));
    expect(meters).toHaveLength(1);
    expect(meters[0]?.days).toBe(20 / (DEFAULT_DAILY_FEED_KG_PER_HEAD * 4));
    expect(meters[0]?.dailyDraw).toBe(DEFAULT_DAILY_FEED_KG_PER_HEAD * 4);
    expect(meters[0]?.estimated).toBe(true);
    expect(meters[0]?.note).toContain('Estimate');
    expect(meters[0]?.note).toContain('not an engine reading');
  });

  test('estimates water at the default draw with a single head fallback', () => {
    const meters = herdReserveMeters(herd({ waterReserveL: 60 }));
    expect(meters[0]).toMatchObject({
      id: 'water',
      days: 60 / DEFAULT_DAILY_WATER_L_PER_HEAD,
      estimated: true,
      unit: 'L',
    });
  });

  test('treats a published zero as reported rather than missing', () => {
    const meters = herdReserveMeters(
      herd({ nutrition: { feedDaysRemaining: 0 } }),
    );
    expect(meters[0]).toMatchObject({ id: 'feed', days: 0, estimated: false });
  });

  test('is empty without reserves or published days', () => {
    expect(herdReserveMeters(herd())).toEqual([]);
  });
});

describe('herd lifecycle', () => {
  test('lists the current stage rows with days and days left', () => {
    const stages = herdLifecycle(
      herd({
        breeding: { status: 'bred', daysBred: 20 },
        calvingDue: { dueDay: 100 },
        lactationDay: 10,
      }),
      95,
    );
    expect(stages).toEqual([
      { id: 'breeding', label: 'Bred', day: 20 },
      { id: 'calving', label: 'Calving due', day: 100, daysLeft: 5 },
      { id: 'lactating', label: 'Lactating', day: 10 },
    ]);
  });

  test('omits days left when the current day is unknown', () => {
    const stages = herdLifecycle(herd({ calvingDue: { dueDay: 100 } }));
    expect(stages).toEqual([{ id: 'calving', label: 'Calving due', day: 100 }]);
  });

  test('omits a negative countdown when calving falls in another year', () => {
    const stages = herdLifecycle(
      herd({ calvingDue: { dueDay: 40, dueYearIndex: 2 } }),
      320,
      1,
    );
    expect(stages).toEqual([{ id: 'calving', label: 'Calving due', day: 40 }]);
  });

  test('keeps the countdown when the due year matches', () => {
    const stages = herdLifecycle(
      herd({ calvingDue: { dueDay: 40, dueYearIndex: 1 } }),
      20,
      1,
    );
    expect(stages).toEqual([
      { id: 'calving', label: 'Calving due', day: 40, daysLeft: 20 },
    ]);
  });

  test('reports an open breeding status without a day', () => {
    expect(herdLifecycle(herd({ breeding: { status: 'open' } }))).toEqual([
      { id: 'breeding', label: 'Open for breeding' },
    ]);
  });

  test('is empty when no lifecycle values are reported', () => {
    expect(herdLifecycle(herd())).toEqual([]);
  });
});

describe('herd condition band', () => {
  test('bands a healthy herd as good with a success tone', () => {
    expect(herdConditionBand(herd({ healthPct: 86 }))).toMatchObject({
      band: 'good',
      label: 'Good',
      tone: 'success',
      value: 86,
      source: 'health',
    });
  });

  test('bands mid and low condition with warning and danger tones', () => {
    expect(herdConditionBand(herd({ healthPct: 70 }))).toMatchObject({
      band: 'fair',
      tone: 'warning',
    });
    expect(herdConditionBand(herd({ healthPct: 45 }))).toMatchObject({
      band: 'poor',
      tone: 'danger',
    });
  });

  test('falls back to the welfare score when health is missing', () => {
    expect(
      herdConditionBand(
        herd({
          welfare: {
            score: 55,
            band: 'fair',
            premiumMultiplier: 1,
            eligible: false,
          },
        }),
      ),
    ).toMatchObject({
      band: 'poor',
      tone: 'danger',
      value: 55,
      source: 'welfare',
    });
  });

  test('reports not tested without inventing a value', () => {
    const band = herdConditionBand(herd());
    expect(band).toMatchObject({
      band: 'unknown',
      label: 'Not tested',
      tone: 'muted',
    });
    expect(band.value).toBeUndefined();
    expect(band.detail).toContain('No health');
  });
});

describe('linked records', () => {
  const records: readonly EntityRecordView[] = [
    record({
      kind: 'saleQuote',
      id: 'Q-1',
      label: 'Cull quote',
      fields: { priceCentsPerHead: 15000, head: 3 },
      links: ['H-1'],
    }),
    record({
      kind: 'saleQuote',
      id: 'Q-2',
      fields: { priceCentsPerHead: 12000 },
      links: ['H-2'],
    }),
    record({
      kind: 'ration',
      id: 'R-1',
      fields: { quantityKg: 50, herdId: 'H-1' },
    }),
    record({ kind: 'ration', id: 'R-2', fields: { quantityKg: 8 } }),
  ];

  test('cull quote keeps only sale rows linked to the herd', () => {
    expect(cullQuote(records, 'H-1').map((row) => row.id)).toEqual(['Q-1']);
    const quote = cullQuote(records, 'H-1')[0];
    expect(quote?.rows).toContainEqual({
      label: 'Price Cents Per Head',
      value: '$150.00',
    });
  });

  test('ration summary keeps feed rows linked by links or field id', () => {
    expect(rationSummary(records, 'H-1').map((row) => row.id)).toEqual(['R-1']);
    expect(rationSummary(records, 'H-1')[0]?.rows[0]?.value).toBe('50 kg');
  });
});

describe('herd alerts', () => {
  test('keeps alerts that mention the herd and drops the rest', () => {
    const lines = herdAlerts(
      [
        { id: 'A-1', message: 'Herd H-1 is low on feed', severity: 'high' },
        {
          id: 'A-2',
          message: 'Heat watch',
          data: { herdId: 'H-1' },
          severity: 'medium',
        },
        { id: 'A-3', message: 'Herd H-2 needs water' },
      ],
      'H-1',
    );
    expect(lines.map((line) => line.id)).toEqual(['A-1', 'A-2']);
    expect(lines[0]?.tone).toBe('danger');
    expect(lines[1]?.tone).toBe('warning');
  });

  test('is empty without matching alerts', () => {
    expect(herdAlerts([], 'H-1')).toEqual([]);
  });
});

describe('saleBlock', () => {
  test('blocks a sale while a withdrawal clock is running', () => {
    const block = saleBlock(herd({ withdrawal: { meatDays: 5 } }));
    expect(block?.daysRemaining).toBe(5);
    expect(block?.reason).toContain('blocks this sale');
  });

  test('blocks when the herd flags withdrawal as blocked', () => {
    const block = saleBlock(herd({ withdrawal: { blocked: true } }));
    expect(block?.reason).toBe('A treatment withdrawal blocks this sale.');
  });

  test('prefers the longest clock and uses treatment records', () => {
    const block = saleBlock(herd({ withdrawal: { milkDays: 2 } }), [
      record({
        kind: 'treatment',
        fields: { herdId: 'H-1', withdrawalDays: 9 },
      }),
    ]);
    expect(block?.daysRemaining).toBe(9);
  });

  test('is undefined without any withdrawal', () => {
    expect(saleBlock(herd())).toBeUndefined();
  });

  test('blocks on a movement standstill before any withdrawal', () => {
    const block = saleBlock(
      herd({
        standstill: { daysRemaining: 4, quarantined: false },
        withdrawal: { meatDays: 9 },
      }),
    );
    expect(block?.reason).toBe('A movement standstill blocks this sale.');
    expect(block?.daysRemaining).toBe(4);
  });

  test('blocks on quarantine when no standstill days remain', () => {
    const block = saleBlock(
      herd({ standstill: { daysRemaining: 0, quarantined: true } }),
    );
    expect(block?.reason).toBe('A disease quarantine blocks this sale.');
  });
});

describe('welfareReadout', () => {
  test('reads the band, score, premium and component scores', () => {
    const welfare = welfareReadout(
      herd({
        welfare: {
          score: 62,
          band: 'acceptable',
          premiumMultiplier: 0.97,
          eligible: false,
          components: {
            space: 10,
            housing: 12,
            health: 18,
            bedding: 6,
            scc: 8,
            care: 4,
            procedure: 2,
            facility: 7,
          },
          issues: ['overstocked', 'stale bedding'],
        },
      }),
    );
    expect(welfare?.band).toBe('acceptable');
    expect(welfare?.score).toBe(62);
    expect(welfare?.premiumMultiplier).toBe(0.97);
    expect(welfare?.eligible).toBe(false);
    expect(welfare?.components.map((part) => part.id)).toEqual([
      'space',
      'housing',
      'health',
      'bedding',
      'scc',
      'care',
      'procedure',
      'facility',
    ]);
    expect(welfare?.components[0]).toEqual({
      id: 'space',
      label: 'Space',
      value: 10,
    });
    expect(welfare?.issues).toEqual(['overstocked', 'stale bedding']);
  });

  test('keeps only the components the engine reported', () => {
    const welfare = welfareReadout(
      herd({ welfare: { score: 80, band: 'good', components: { space: 25 } } }),
    );
    expect(welfare?.components).toEqual([
      { id: 'space', label: 'Space', value: 25 },
    ]);
    expect(welfare?.issues).toEqual([]);
  });

  test('is undefined without a welfare block', () => {
    expect(welfareReadout(herd())).toBeUndefined();
  });
});

describe('saleGate', () => {
  test('lists every check in engine order', () => {
    expect(saleGate(herd()).blocks.map((block) => block.id)).toEqual([
      'standstill',
      'quarantine',
      'withdrawal',
      'certificate',
      'traceability',
      'buyer-test',
    ]);
  });

  test('a clear herd is not blocked but unpublished checks stay unproven', () => {
    const gate = saleGate(herd());
    expect(gate.blocked).toBe(false);
    expect(gate.blocks.filter((block) => block.status === 'open')).toHaveLength(
      2,
    );
    const unpublished = gate.blocks.filter(
      (block) => block.status === 'not-published',
    );
    expect(unpublished.map((block) => block.id)).toEqual([
      'withdrawal',
      'certificate',
      'traceability',
      'buyer-test',
    ]);
    for (const block of unpublished) {
      expect(block.detail).toBeDefined();
    }
  });

  test('a standstill blocks the gate and carries a remedy', () => {
    const gate = saleGate(
      herd({ standstill: { daysRemaining: 4, quarantined: false } }),
    );
    expect(gate.blocked).toBe(true);
    const standstill = gate.blocks[0];
    expect(standstill?.status).toBe('blocked');
    expect(standstill?.daysRemaining).toBe(4);
    expect(standstill?.remedy).toContain('standstill_status');
  });

  test('quarantine blocks the gate', () => {
    const gate = saleGate(
      herd({ standstill: { daysRemaining: 0, quarantined: true } }),
    );
    expect(gate.blocked).toBe(true);
    expect(gate.blocks[1]?.status).toBe('blocked');
  });

  test('withdrawal blocks with its cause and days', () => {
    const gate = saleGate(herd({ withdrawal: { meatDays: 5 } }));
    expect(gate.blocked).toBe(true);
    const withdrawal = gate.blocks.find((block) => block.id === 'withdrawal');
    expect(withdrawal?.status).toBe('blocked');
    expect(withdrawal?.daysRemaining).toBe(5);
    expect(withdrawal?.detail).toContain('blocks this sale');
  });
});

describe('isSaleAction', () => {
  test('recognizes the sale-class guided verbs', () => {
    for (const id of [
      'sell-livestock',
      'auction-livestock',
      'process-livestock',
      'cull',
    ]) {
      expect(isSaleAction(id)).toBe(true);
    }
    expect(isSaleAction('feed')).toBe(false);
  });
});


describe('species module registry', () => {
  test('poultry gets Eggs and Lifecycle and loses Breeding', () => {
    const ids = herdTabsFor('layer').map((tab) => tab.id);
    expect(ids).toContain('eggs');
    expect(ids).toContain('lifecycle');
    expect(ids).not.toContain('breeding');
  });

  test('a broiler gets the batch tab and no Eggs tab', () => {
    const broiler = herdTabsFor('broiler').map((tab) => tab.id);
    expect(broiler).toContain('batch');
    expect(broiler).not.toContain('eggs');
    expect(herdTabsFor('layer').map((tab) => tab.id)).not.toContain('batch');
  });

  test('each species family adds its own tab', () => {
    expect(herdTabsFor('dairy_cow').map((tab) => tab.id)).toContain('milking');
    expect(herdTabsFor('sheep').map((tab) => tab.id)).toContain('wool');
    expect(herdTabsFor('swine').map((tab) => tab.id)).toContain('litter');
    expect(herdTabsFor('feedlot').map((tab) => tab.id)).toContain('batch');
    expect(herdTabsFor('dairy_cow').map((tab) => tab.id)).toContain('grazing');
    expect(herdTabsFor('beef_cow_calf').map((tab) => tab.id)).toContain(
      'grazing',
    );
  });

  test('a guardian dog is never sellable and has no Sell tab', () => {
    expect(speciesSellable('guardian_dog')).toBe(false);
    expect(herdTabsFor('guardian_dog').map((tab) => tab.id)).not.toContain(
      'sell',
    );
    expect(speciesModule('guardian_dog').sellNote).toContain('retired');
  });

  test('an unknown species keeps the base tabs', () => {
    expect(herdTabsFor(undefined).map((tab) => tab.id)).toEqual([
      'home',
      'feed',
      'health',
      'breeding',
      'sell',
      'history',
    ]);
  });
});

describe('herd detail readers', () => {
  test('names the product behind each withdrawal clock, longest first', () => {
    expect(
      treatmentClocks(
        herd({
          withdrawalClocks: [
            {
              treatmentId: 'T-1',
              product: 'Penicillin',
              daysRemaining: 2,
              ticksRemaining: 8,
            },
            {
              treatmentId: 'T-2',
              product: 'Oxytocin',
              daysRemaining: 5,
              ticksRemaining: 20,
            },
          ],
        }),
      ),
    ).toEqual([
      { label: 'Oxytocin', days: 5, treatmentId: 'T-2', product: 'Oxytocin' },
      {
        label: 'Penicillin',
        days: 2,
        treatmentId: 'T-1',
        product: 'Penicillin',
      },
    ]);
  });

  test('keeps the treated animal ids on a withdrawal clock', () => {
    expect(
      treatmentClocks(
        herd({
          withdrawalClocks: [
            {
              treatmentId: 'T-3',
              product: 'Penicillin',
              daysRemaining: 3,
              ticksRemaining: 12,
              animalIds: ['A-1', 'A-2'],
            },
          ],
        }),
      ),
    ).toEqual([
      {
        label: 'Penicillin',
        days: 3,
        treatmentId: 'T-3',
        product: 'Penicillin',
        animalIds: ['A-1', 'A-2'],
      },
    ]);
  });

  test('reads egg-lay and flock only when the observation carries them', () => {
    expect(eggLayReadout(herd())).toBeUndefined();
    expect(flockReadout(herd())).toBeUndefined();
    expect(
      eggLayReadout(
        herd({
          eggLay: {
            uncollectedEggs: 12,
            layingHead: 50,
            layMultiplier: 0.9,
            enablingTool: 'collect',
          },
        }),
      ),
    ).toEqual({
      uncollectedEggs: 12,
      layingHead: 50,
      layMultiplier: 0.9,
      enablingTool: 'collect',
    });
    expect(
      flockReadout(herd({ flock: { registered: true, photoperiodHours: 14 } })),
    ).toMatchObject({ registered: true, photoperiodHours: 14 });
  });

  test('names the fly risk band with a one-line meaning', () => {
    expect(flyRiskBandWord('high')).toEqual({
      label: 'high - fly season with no recent control',
      tone: 'danger',
    });
    expect(flyRiskBandWord('managed')?.tone).toBe('success');
    expect(flyRiskBandWord('off')?.label).toContain('off season');
    expect(flyRiskBandWord('custom')?.label).toBe('custom');
  });

  test('reads eggs per hen per day and the housing egg premium', () => {
    const readout = eggLayReadout(
      herd({
        eggLay: {
          uncollectedEggs: 12,
          layingHead: 50,
          layMultiplier: 0.9,
          eggsPerHenPerDay: 0.765,
          eggPremiumMultiplier: 1.12,
          housingKind: 'freerange',
          housingGradeLabel: 'free-range premium',
        },
      }),
    );
    expect(readout).toMatchObject({
      eggsPerHenPerDay: 0.765,
      eggPremiumMultiplier: 1.12,
      housingKind: 'freerange',
      housingGradeLabel: 'free-range premium',
    });
  });

  test('standstill is read only when active', () => {
    expect(
      standstillReadout(herd({ standstill: { daysRemaining: 0, quarantined: false } })),
    ).toBeUndefined();
    expect(
      standstillReadout(herd({ standstill: { daysRemaining: 4, quarantined: false } })),
    ).toEqual({ daysRemaining: 4, quarantined: false });
    expect(
      standstillReadout(herd({ standstill: { daysRemaining: 0, quarantined: true } })),
    ).toEqual({ daysRemaining: 0, quarantined: true });
  });

  test('reads the condition score and copper band without inventing values', () => {
    expect(nutritionReadout(herd())).toBeUndefined();
    expect(
      nutritionReadout(herd({ nutrition: { conditionScore: 3.2, feedDaysRemaining: 4 } })),
    ).toEqual({ conditionScore: 3.2, feedDaysRemaining: 4 });
    expect(mineralReadout(herd())).toBeUndefined();
    expect(
      mineralReadout(
        herd({ mineral: { deficiencyFlags: ['copper'], copperBand: 'high' } }),
      ),
    ).toEqual({ deficiencyFlags: ['copper'], copperBand: 'high' });
  });

  test('reads the bounded copper projection without recomputing it', () => {
    const readout = mineralReadout(
      herd({
        mineral: {
          deficiencyFlags: [],
          copperBand: 'high',
          copper: {
            speciesId: 'sheep',
            sensitive: true,
            toxicMgPerHead: 50,
            copperMgPerKg: 160,
            mineralInventoryKg: 1,
            dailyNeedKg: 0.2,
            doseMgPerHead: 16,
            severityPct: 32,
            marginMgPerHead: 34,
            recommendedProductId: 'sheep-mineral',
            provisional: true,
            note: 'cattle mineral fed to sheep',
            withdrawal: {
              active: true,
              copperCause: true,
              ticksRemaining: 112,
              daysRemaining: 28,
              untilYearIndex: 0,
              untilDay: 29,
            },
            saleGate: {
              allowed: false,
              code: 'WITHDRAWAL_ACTIVE',
              attributionCapped: false,
              attributionCapHead: 100,
            },
          },
        },
      }),
    );
    expect(readout?.copper?.speciesId).toBe('sheep');
    expect(readout?.copper?.toxicMgPerHead).toBe(50);
    expect(readout?.copper?.marginMgPerHead).toBe(34);
    expect(readout?.copper?.withdrawal).toEqual({
      active: true,
      copperCause: true,
      ticksRemaining: 112,
      daysRemaining: 28,
      untilYearIndex: 0,
      untilDay: 29,
    });
    expect(readout?.copper?.saleGate?.code).toBe('WITHDRAWAL_ACTIVE');
  });

  test('a batch hatch countdown stays correct across a year boundary', () => {
    const stages = poultryBatchTimeline(
      herd({
        poultryBatches: [
          {
            id: 'B-1',
            kind: 'layers',
            phase: 'incubating',
            eggsSet: 60,
            hatched: 0,
            birdCount: 60,
            hatchYearIndex: 1,
            hatchDay: 5,
          },
        ],
      }),
      350,
      0,
    );
    expect(stages[0]?.daysLeft).toBe(20);
    expect(stages[0]?.note).toBe('to hatch');
  });

  test('a batch with no dated next step reports no countdown', () => {
    const stages = poultryBatchTimeline(
      herd({
        poultryBatches: [
          {
            id: 'B-2',
            kind: 'broilers',
            phase: 'finish',
            eggsSet: 0,
            hatched: 0,
            birdCount: 10,
          },
        ],
      }),
      100,
      0,
    );
    expect(stages[0]?.daysLeft).toBeUndefined();
  });
});

describe('ration readout', () => {
  test('reads the engine ration block and formats its rows', () => {
    const readout = rationReadout(
      herd({
        ration: {
          rationId: 'R-DAIRY',
          components: ['hay', 'silage'],
          missing: ['mineral-mix'],
          complete: false,
          completeness: 0.5,
          substituteOnly: true,
          outputMultiplier: 0.75,
          forbidden: [],
          feedDaysRemaining: 4,
          feedValueCentsPerKg: 30,
          switchPenalty: {
            active: true,
            daysOnRation: 2,
            daysLeft: 5,
            endsYearIndex: 0,
            endsDay: 10,
            healthPenaltyPerDay: 0.6,
          },
        },
      }),
    );
    expect(readout?.completeness).toBe(0.5);
    expect(readout?.switch).toEqual({
      active: true,
      daysOnRation: 2,
      daysLeft: 5,
      endsYearIndex: 0,
      endsDay: 10,
      healthPenaltyPerDay: 0.6,
    });
    if (readout === undefined) throw new Error('missing ration readout');
    const rows = rationLines(readout);
    expect(rows.map((row) => row.label)).toContain('Missing');
    expect(rows.map((row) => row.label)).toContain('Days on ration');
    expect(rows.find((row) => row.label === 'Missing')?.tone).toBe('danger');
  });

  test('is absent without a completeness figure', () => {
    expect(rationReadout(herd())).toBeUndefined();
    expect(
      rationReadout(herd({ ration: { components: ['hay'] } })),
    ).toBeUndefined();
  });
});

describe('herd care rows', () => {
  test('reads the engine care-due projection without recomputing it', () => {
    const rows = herdCareRows({
      herdCare: [
        {
          herdId: 'H-1',
          due: ['milking', 'hoof trim'],
          neglected: true,
          withdrawalTicks: 3,
          disease: { pathogen: 'mastitis', severity: 2, quarantined: true },
          housingHeadroom: 4,
          beddingAgeDays: 9,
          dueDay: 120,
          enablingTool: 'manage_livestock',
          blockedCapabilities: ['veterinary'],
          alternatives: ['hire_vet'],
        },
        { herdId: '' },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.herdId).toBe('H-1');
    expect(rows[0]?.due).toEqual(['milking', 'hoof trim']);
    expect(rows[0]?.neglected).toBe(true);
    expect(rows[0]?.disease).toEqual({
      pathogen: 'mastitis',
      severity: 2,
      quarantined: true,
    });
    expect(rows[0]?.enablingTool).toBe('manage_livestock');
  });

  test('is empty when readiness does not publish herdCare', () => {
    expect(herdCareRows(undefined)).toEqual([]);
    expect(herdCareRows({})).toEqual([]);
  });
});

describe('milk readouts', () => {
  test('reads the last milk test, never a derived grade', () => {
    expect(
      milkReadout(
        herd({
          milk: {
            fatPct: 4.1,
            proteinPct: 3.3,
            testedDay: 88,
            testedYearIndex: 2,
          },
        }),
      ),
    ).toEqual({
      fatPct: 4.1,
      proteinPct: 3.3,
      testedDay: 88,
      testedYearIndex: 2,
    });
  });

  test('an untested herd has no readout and no invented zeroes', () => {
    expect(milkReadout(herd())).toBeUndefined();
    expect(milkReadout(herd({ milk: {} }))).toBeUndefined();
  });

  test('a published clear hold is a clear, an absent hold is not', () => {
    expect(
      milkHoldReadout(
        herd({
          milkHold: {
            active: false,
            untilTick: null,
            remainingTicks: 0,
            daysRemaining: 0,
          },
        }),
      ),
    ).toEqual({
      active: false,
      untilTick: null,
      remainingTicks: 0,
      daysRemaining: 0,
    });
    expect(milkHoldReadout(herd())).toBeUndefined();
  });

  test('an active hold keeps its days left and until tick', () => {
    expect(
      milkHoldReadout(
        herd({
          milkHold: {
            active: true,
            untilTick: 720,
            remainingTicks: 144,
            daysRemaining: 6,
          },
        }),
      ),
    ).toEqual({
      active: true,
      untilTick: 720,
      remainingTicks: 144,
      daysRemaining: 6,
    });
  });
});

describe('wool readout', () => {
  test('reads the clip grade, fleece age and annual clip state', () => {
    expect(
      woolReadout(
        herd({
          wool: {
            grade: 'B',
            daysSinceShear: 120,
            clipTakenThisYear: false,
          },
        }),
      ),
    ).toEqual({
      grade: 'B',
      daysSinceShear: 120,
      clipTakenThisYear: false,
    });
  });

  test('a never-shorn fleece keeps a null age, not a zero', () => {
    expect(
      woolReadout(
        herd({
          wool: { grade: 'C', daysSinceShear: null, clipTakenThisYear: true },
        }),
      ),
    ).toEqual({ grade: 'C', daysSinceShear: null, clipTakenThisYear: true });
  });

  test('is undefined without a published grade', () => {
    expect(woolReadout(herd())).toBeUndefined();
    expect(woolReadout(herd({ wool: {} }))).toBeUndefined();
  });
});

describe('poultry flock summary header', () => {
  test('names hen classes and condition band', () => {
    const lines = speciesHeaderFacts(
      herd({
        species: 'layer',
        healthPct: 72,
        poultryBatches: [
          { kind: 'layer', birdCount: 60 },
          { kind: 'pullet', birdCount: 40 },
        ],
      }),
    );
    expect(lines.find((line) => line.label === 'Hens by class')?.value).toBe(
      'layer 60 · pullet 40',
    );
    const health = lines.find((line) => line.label === 'Flock health');
    expect(health?.value).toBe('72%');
    expect(health?.tone).toBe('warning');
  });
});
