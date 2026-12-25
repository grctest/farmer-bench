import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  FarmScoreView,
  SessionView,
  TurnContext,
} from '../src/api/types.ts';
import { SeasonRecap } from '../src/components/game/season-recap.tsx';
import {
  buildSeasonRecap,
  type SeasonRecapInput,
  seasonRecapDue,
} from '../src/game/season-recap.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#season-recap]]
function session(overrides: Partial<SessionView> = {}): SessionView {
  return {
    sessionId: 'session-1',
    runRef: 'run-1',
    mode: 'manual',
    status: 'completed',
    participant: 'local',
    seedVisible: false,
    day: 365,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'night',
    roundsLeft: 2,
    cashCents: 1_250_000,
    debtCents: 400_000,
    navCents: 3_100_000,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

function context(
  overrides: {
    finance?: Partial<TurnContext['finance']>;
    roundBudget?: Partial<TurnContext['roundBudget']>;
  } = {},
): TurnContext {
  return {
    finance: {
      cashCents: 1_260_000,
      debtCents: 390_000,
      operatingLineCents: 500_000,
      navCents: 3_200_000,
      ...overrides.finance,
    },
    roundBudget: { used: 42, left: 3, max: 45, ...overrides.roundBudget },
  } as unknown as TurnContext;
}

function score(overrides: Partial<FarmScoreView> = {}): FarmScoreView {
  return {
    outcome: 'completed',
    profitable: true,
    profitCents: 275_000,
    opening: { total: 2_825_000, cash: 500_000 },
    terminal: {
      total: 3_100_000,
      cash: 1_250_000,
      livestock: 800_000,
      apiary: 50_000,
      growingCrops: 200_000,
      inventory: 100_000,
    },
    ...overrides,
  };
}

function entry(category: string, code: string, day = 10) {
  return { category, code, day };
}

function fullInput(
  overrides: Partial<SeasonRecapInput> = {},
): SeasonRecapInput {
  return {
    session: session(),
    context: context(),
    score: score(),
    journal: [
      entry('crops', 'OK'),
      entry('crops', 'INSUFFICIENT_FUNDS'),
      entry('animals', 'HOUSING_CAP_EXCEEDED'),
      entry('money', 'INSUFFICIENT_FUNDS'),
      entry('other', 'QUEUED'),
    ],
    ...overrides,
  };
}

describe('buildSeasonRecap', () => {
  test('builds every section from a full input', () => {
    const recap = buildSeasonRecap(fullInput());
    expect(recap.summary.daysPlayed.value).toBe('365 of 365 days');
    expect(recap.summary.yearIndex.value).toBe('Year 1');
    expect(recap.summary.finalPhase.value).toBe('Night');
    expect(recap.summary.roundsUsed.value).toBe('42 of 45 rounds');
    expect(recap.money.settled.map((row) => [row.label, row.cents])).toEqual([
      ['Cash', 1_260_000],
      ['Debt', 390_000],
      ['Operating line', 500_000],
      ['NAV', 3_200_000],
    ]);
    expect(recap.score.total).toMatchObject({
      state: 'reported',
      cents: 3_100_000,
      value: '$31,000.00',
    });
    expect(recap.score.gates.map((row) => row.value)).toEqual([
      'Completed',
      'Yes',
    ]);
    expect(recap.decisions.categories.map((row) => row.value)).toEqual([
      '2 decisions',
      '1 decision',
      '1 decision',
      '1 decision',
    ]);
    expect(recap.next).toEqual([
      'Start a new season',
      'Review the run report',
      'Try practice mode',
    ]);
  });

  test('attributes served business slices to the money recap', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          desks: {
            tax: {
              incomeCents: 900_000,
              taxDueCents: 120_000,
              prepaidCents: 40_000,
              balanceDueCents: 80_000,
              filedThisYear: false,
              extensionThisYear: true,
            },
            labour: {
              assessedPenaltyCents: 12_000,
              penaltyNoticeCount: 2,
              unfiledMarkers: [],
              reserveBondCents: 50_000,
              onCallHead: 1,
              reserveConfigured: true,
              freshAsOfDay: 300,
            },
            lender: {
              pledgedCollateralIds: ['LOT-1'],
              payoffReadyIds: [],
              releasedLienIds: [],
              pledgedLots: [],
              receiptedGrainCents: 100_000,
              advanceCents: 70_000,
              enforcementActive: false,
              nextCovenantCheckDay: 120,
            },
          },
        } as unknown as TurnContext,
      }),
    );
    expect(
      recap.money.settled.find((row) => row.label === 'Tax prepaid'),
    ).toMatchObject({ state: 'settled', cents: 40_000 });
    expect(
      recap.money.settled.find((row) => row.label === 'Labour penalties'),
    ).toMatchObject({ state: 'settled', cents: 12_000 });
    expect(
      recap.money.settled.find((row) => row.label === 'Labour reserve bond'),
    ).toMatchObject({ state: 'settled', cents: 50_000 });
    expect(
      recap.money.estimated.find((row) => row.label === 'Tax balance due'),
    ).toMatchObject({
      state: 'estimated',
      cents: 80_000,
      detail: 'Engine year-to-date figure; not a filed return',
    });
    expect(
      recap.money.estimated.find((row) => row.label === 'Borrowing base'),
    ).toMatchObject({
      state: 'estimated',
      cents: 70_000,
      detail: 'Lender advance on pledged collateral; not cash in hand',
    });
  });

  test('reports missing score and context honestly instead of zero', () => {
    const recap = buildSeasonRecap({
      session: session({ navCents: undefined }),
    });
    expect(recap.summary.roundsUsed.state).toBe('not reported');
    expect(recap.summary.roundsUsed.value).toBeUndefined();
    expect(
      recap.money.settled.find((row) => row.label === 'Operating line'),
    ).toMatchObject({ state: 'not reported' });
    expect(
      recap.money.settled.find((row) => row.label === 'NAV'),
    ).toMatchObject({ state: 'not reported' });
    for (const row of recap.money.estimated) {
      expect(row.state).toBe('not reported');
      expect(row.cents).toBeUndefined();
    }
    expect(recap.score.total.state).toBe('not reported');
    expect(recap.score.components[0]?.state).toBe('not reported');
    expect(recap.score.gates.every((row) => row.state === 'not reported')).toBe(
      true,
    );
    expect(
      recap.decisions.categories.every((row) => row.state === 'not reported'),
    ).toBe(true);
    expect(recap.decisions.failures[0]?.state).toBe('not reported');
  });

  test('keeps a reported zero and never invents one', () => {
    const recap = buildSeasonRecap({
      session: session({ cashCents: 0, debtCents: 0 }),
    });
    const cash = recap.money.settled.find((row) => row.label === 'Cash');
    expect(cash).toMatchObject({ state: 'settled', cents: 0 });
    const herd = recap.money.estimated.find(
      (row) => row.label === 'Herd value',
    );
    expect(herd?.state).toBe('not reported');
    expect(herd?.cents).toBeUndefined();
  });

  test('separates settled money from estimated projections', () => {
    const recap = buildSeasonRecap(fullInput());
    const settledLabels = recap.money.settled.map((row) => row.label);
    const estimatedLabels = recap.money.estimated.map((row) => row.label);
    expect(settledLabels).not.toContain('Herd value');
    expect(estimatedLabels).not.toContain('Cash');
    expect(recap.money.settled.every((row) => row.state === 'settled')).toBe(
      true,
    );
    expect(
      recap.money.estimated.every((row) => row.state === 'estimated'),
    ).toBe(true);
    expect(recap.money.estimated[0]).toMatchObject({
      label: 'Herd value',
      cents: 850_000,
    });
    expect(recap.money.estimated[0]?.detail).toContain('not settled cash');
  });

  test('groups failure codes by count with plain explanations', () => {
    const recap = buildSeasonRecap(
      fullInput({
        journal: [
          entry('crops', 'INSUFFICIENT_FUNDS'),
          entry('crops', 'INSUFFICIENT_FUNDS'),
          entry('animals', 'HOUSING_CAP_EXCEEDED'),
          entry('money', 'INSUFFICIENT_FUNDS'),
          entry('animals', 'HOUSING_CAP_EXCEEDED'),
          entry('other', 'PHASE_ADVANCEMENT_NOT_FINAL'),
          entry('other', 'BATCH_TOO_LARGE'),
          entry('other', 'OK'),
          entry('other', 'QUEUED'),
        ],
      }),
    );
    expect(recap.decisions.failures.map((row) => row.label)).toEqual([
      'INSUFFICIENT_FUNDS',
      'HOUSING_CAP_EXCEEDED',
      'BATCH_TOO_LARGE',
    ]);
    expect(recap.decisions.failures[0]).toMatchObject({
      value: '3×',
      detail: 'Not enough cash.',
    });
    expect(recap.decisions.failures[1]).toMatchObject({
      value: '2×',
      detail: 'Housing is full.',
    });
  });

  test('renders the recap as a labelled dialog with text state labels', () => {
    const recap = buildSeasonRecap(fullInput());
    const html = renderToStaticMarkup(
      createElement(SeasonRecap, {
        recap,
        onDismiss: () => {},
        onNewSeason: () => {},
      }),
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-labelledby="season-recap-heading"');
    expect(html).toContain('id="season-recap-heading"');
    expect(html).toContain('Money · settled');
    expect(html).toContain('Money · estimated');
    expect(html).toContain('estimated');
    expect(html).toContain('$12,600.00');
    expect(html).toContain('Start a new season');
    expect(html).toContain('Close');
  });

  test('summarizes realized rain, the regional gap, regime and heat dome', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          fields: [
            { id: 'F-1', seasonPrecipMm: 214, seasonAnchorGapMm: -54 },
            { id: 'F-2', seasonPrecipMm: 214, seasonAnchorGapMm: -54 },
          ],
          weather: {
            today: {
              forecastBand: { regime: 'dry' },
              heatDome: { armed: true, hotDayStreak: 2 },
            },
            days: [],
          },
        } as unknown as TurnContext,
      }),
    );
    expect(recap.weather).toContainEqual({
      label: 'Season rain',
      state: 'reported',
      value: '214 mm',
      detail: 'Realized on the fields',
    });
    expect(recap.weather).toContainEqual({
      label: 'Gap to regional normal',
      state: 'reported',
      value: '54 mm behind',
      detail: 'Estimate against a regional average, not a forecast',
    });
    expect(recap.weather).toContainEqual({
      label: 'Regime at close',
      state: 'reported',
      value: 'Dry',
    });
    expect(recap.weather).toContainEqual({
      label: 'Heat dome',
      state: 'reported',
      value: 'Armed',
      detail: '2 hot day streak',
    });
  });

  test('reports the field spread instead of hiding a dry field behind the max', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          fields: [
            { id: 'F-1', seasonPrecipMm: 214, seasonAnchorGapMm: -54 },
            { id: 'F-2', seasonPrecipMm: 130, seasonAnchorGapMm: -138 },
          ],
          weather: {
            today: {
              forecastBand: { regime: 'dry' },
              heatDome: { armed: false },
            },
            days: [],
          },
        } as unknown as TurnContext,
      }),
    );
    expect(recap.weather).toContainEqual({
      label: 'Season rain',
      state: 'reported',
      value: '130-214 mm',
      detail:
        'Range across 2 fields; the gap below belongs to the wettest field',
    });
    expect(recap.weather).toContainEqual({
      label: 'Gap to regional normal',
      state: 'reported',
      value: '54 mm behind',
      detail: 'Estimate against a regional average, not a forecast',
    });
  });

  test('reports weather rows it does not have instead of zeros', () => {
    const recap = buildSeasonRecap({ session: session() });
    const labels = recap.weather.map((row) => [row.label, row.state]);
    expect(labels).toEqual([
      ['Season rain', 'not reported'],
      ['Gap to regional normal', 'not reported'],
      ['Regime at close', 'not reported'],
      ['Heat dome', 'not reported'],
    ]);
  });

  test('marks absent rows as not reported in the dialog', () => {
    const recap = buildSeasonRecap({ session: session() });
    const html = renderToStaticMarkup(
      createElement(SeasonRecap, {
        recap,
        onDismiss: () => {},
        onNewSeason: () => {},
      }),
    );
    expect(html).toContain('not reported');
    expect(html).not.toContain('$0.00');
  });

  test('spatial evidence reports world, LOD failure and capped parity honestly', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          spatial: {
            worldScope: 'world-7',
            cacheVersion: 4,
            cacheBumps: 2,
            lastBumpReason: 'zone-commits:2',
            fields: [
              {
                fieldId: 'F-001',
                cellM: 5,
                lodDegraded: true,
                checksum: 'abcdef0123456789',
              },
            ],
          },
          notices: [
            {
              id: 'N-1',
              code: 'GRID_LOD_DOWNGRADE',
              message: 'LOD guard: 1m -> 5m',
              day: 3,
              yearIndex: 0,
              phase: 'night',
            },
          ],
          noticesDropped: 4,
        } as unknown as TurnContext,
      }),
    );
    const byLabel = new Map(recap.spatial.map((row) => [row.label, row]));
    expect(byLabel.get('Grid world')?.value).toBe('not reported');
    expect(byLabel.get('Grid world')?.detail).toContain('world-7');
    expect(byLabel.get('Roll-up cache')?.value).toBe('v4');
    expect(byLabel.get('Roll-up cache')?.detail).toContain('zone-commits:2');
    expect(byLabel.get('Field checksums')?.value).toBe('1 of 1 field(s)');
    expect(byLabel.get('LOD')?.value).toBe('fail');
    expect(byLabel.get('Sharded parity')?.value).toBe('unavailable');
    expect(byLabel.get('Sharded parity')?.detail).toContain('capped');
    expect(byLabel.get('Codec verification')?.state).toBe('not reported');
  });

  test('spatial evidence names the day close, strips, layers and burn threshold', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          spatial: {
            worldScope: 'world-7',
            liveChecksum: 'deadbeef',
            layers: [{ name: 'moistureMm', channel: false }],
            estimateLayers: 29,
            namedLayers: 24,
            burnThresholds: [
              {
                name: 'N burn trigger',
                value: 'soilN/totalN > 1.4',
                scope: 'per cell',
              },
            ],
            fields: [
              {
                fieldId: 'F-001',
                qDay: 0.66,
                qualitySource: 'settled',
                strips: [
                  {
                    zoneId: 'Z-1',
                    acres: 6,
                    rows: 6,
                    cells: 60,
                    strips: [],
                    neutral: true,
                  },
                ],
                stripsReconcile: false,
                nutrientQByZone: { 'Z-1': 0.72 },
              },
            ],
          },
        } as unknown as TurnContext,
      }),
    );
    const byLabel = new Map(recap.spatial.map((row) => [row.label, row]));
    expect(byLabel.get('Day close')?.value).toBe('pass');
    expect(byLabel.get('Day close')?.detail).toContain('fair 0.66');
    expect(byLabel.get('Zone strips')?.value).toBe('fail');
    expect(byLabel.get('Zone strips')?.detail).toContain('do not reconcile');
    expect(byLabel.get('Zone strips')?.detail).toContain('neutral');
    expect(byLabel.get('Layer inventory')?.value).toContain('1 name(s)');
    expect(byLabel.get('Layer inventory')?.value).toContain(
      'checksum deadbeef',
    );
    expect(byLabel.get('Burn threshold')?.value).toBe('1 rule(s) · per cell');
  });
});

describe('input evidence lines', () => {
  test('reads nutrition, amendment, irrigation and variety honestly', () => {
    const recap = buildSeasonRecap({
      session: session(),
      context: {
        ...context(),
        fields: [
          {
            fieldId: 'F-1',
            nutrientAdvice: {
              soilNitrogenLbPerAcre: 42,
              sufficiency: {
                limitingNutrient: 'nitrogen',
                nitrogen: { uptakeFraction: 0.8 },
              },
              credits: { totalLbPerAcre: 70 },
            },
            amendmentProfile: {
              records: [],
              slotsUsed: 1,
              slotsCap: 6,
              uptakeFactor: 1.06,
              uptakeCap: 1.2,
              waterFactor: 1.08,
              nitrogenCreditKgHa: 18,
              profiles: [],
            },
            waterBudget: {
              irrigation: {
                events: 2,
                volumeMl: 1.5,
                energyKwh: 12.5,
                costCents: 13_750,
                last: {
                  day: 180,
                  volumeMl: 0.75,
                  energyKwh: 6.25,
                  costCents: 6_875,
                },
              },
            },
          },
        ],
        desks: {
          crop: {
            fieldHistory: [
              {
                fieldId: 'F-1',
                seasons: [
                  { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
                  { cropId: 'corn', yearIndex: 1, yieldPerAcre: 200 },
                ],
                distinctCrops: 1,
              },
            ],
          },
        },
      } as unknown as TurnContext,
    });
    const byLabel = new Map(recap.inputs.map((row) => [row.label, row]));
    expect(byLabel.get('Nutrition · F-1')?.value).toBe(
      'Soil N 42 lb/ac · credit 70 lb/ac · 80% uptake (nitrogen limiting)',
    );
    expect(byLabel.get('Amendments · F-1')?.value).toBe(
      'uptake ×1.06 · water ×1.08 · N 18 kg/ha · avg yield 190 (2 seasons)',
    );
    expect(byLabel.get('Irrigation · F-1')?.value).toBe(
      '1.5 ML · 12.5 kWh · $137.50',
    );
    expect(byLabel.get('Variety performance')?.state).toBe('not reported');
  });

  test('marks every input line missing without a context', () => {
    const recap = buildSeasonRecap({ session: session() });
    expect(recap.inputs.map((row) => row.state)).toEqual([
      'not reported',
      'not reported',
      'not reported',
      'not reported',
    ]);
  });
});

describe('pasture attribution', () => {
  const pastureContext = {
    ...context(),
    desks: {
      pasture: {
        paddocks: [],
        stocking: [
          {
            herdId: 'H-1',
            speciesId: 'beef_cow_calf',
            head: 20,
            animalUnits: 20,
            pastureAcres: 40,
            densityAuHa: 1.24,
            sustainableAuHa: 2,
            conditionPenalty: 0,
            mortalityUplift: 0,
            overstocked: true,
            basis: 'animal units over grazeable pasture acres',
            enablingTool: 'assign_pasture',
          },
        ],
        reserve: {
          pastureAcres: 40,
          estimatedHayKg: 9000,
          silageQualityScore: 72,
          basis: 'standing pasture and stored forage',
        },
        leases: [
          {
            leaseId: 'PASTURE-1',
            acres: 40,
            annualRentCents: 200_000,
            annualRentCentsPerAcre: 5_000,
            installments: [100_000, 100_000],
            noticeDay: 185,
            renewalDay: 185,
            terminated: false,
          },
        ],
        pastureAcres: 40,
        acresPerAum: 1,
        grazingCapacityAum: 40,
        enablingTool: 'manage_pasture',
      },
    },
  } as unknown as TurnContext;

  test('attributes grazing rent and pasture evidence to the year', () => {
    const recap = buildSeasonRecap(fullInput({ context: pastureContext }));
    expect(
      recap.money.estimated.find(
        (row) => row.label === 'Grazing rent (annual)',
      ),
    ).toMatchObject({
      state: 'estimated',
      cents: 200_000,
      detail: 'Contracted annual rent across grazing leases; not posted rent',
    });
    const inputs = new Map(recap.inputs.map((row) => [row.label, row]));
    expect(inputs.get('Pasture')?.value).toBe(
      '40 acres · 0 paddock(s) · 1 herd(s)',
    );
    expect(inputs.get('Stocking')?.value).toBe('1 herd(s) over the band: H-1');
    expect(inputs.get('Forage reserve')?.value).toBe(
      '9000 kg hay · silage 72/100',
    );
    expect(inputs.get('Per-field intake')?.state).toBe('not reported');
    expect(inputs.get('Per-field intake')?.detail).toContain('one herd total');
  });

  test('adds no pasture rows when the slice is absent', () => {
    const recap = buildSeasonRecap(fullInput());
    expect(
      recap.money.estimated.some(
        (row) => row.label === 'Grazing rent (annual)',
      ),
    ).toBe(false);
    expect(recap.inputs.some((row) => row.label === 'Pasture')).toBe(false);
  });
});

describe('enterprise sections', () => {
  test('splits money by enterprise and marks each side settled or estimated', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          machines: [
            {
              machineId: 'M-1',
              name: 'Tractor',
              condition: 90,
              resaleValueCents: 600_000,
            },
            {
              machineId: 'M-2',
              name: 'Sprayer',
              condition: 40,
              resaleValueCents: 200_000,
              outOfService: true,
            },
          ],
          desks: {
            pasture: {
              paddocks: [],
              stocking: [],
              leases: [
                {
                  leaseId: 'PASTURE-1',
                  acres: 40,
                  annualRentCents: 200_000,
                  annualRentCentsPerAcre: 5_000,
                  installments: [],
                  noticeDay: 185,
                  renewalDay: 185,
                  terminated: false,
                },
              ],
              pastureAcres: 40,
              acresPerAum: 1,
              grazingCapacityAum: 40,
              enablingTool: 'manage_pasture',
            },
            labour: {
              assessedPenaltyCents: 12_000,
              penaltyNoticeCount: 2,
              unfiledMarkers: [],
              reserveBondCents: 50_000,
              onCallHead: 1,
              reserveConfigured: true,
              freshAsOfDay: 300,
            },
          },
        } as unknown as TurnContext,
      }),
    );
    const byId = new Map(
      recap.enterprises.map((enterprise) => [enterprise.id, enterprise]),
    );
    expect(
      byId.get('finance')?.money.settled.map((row) => [row.label, row.state]),
    ).toEqual([
      ['Cash', 'settled'],
      ['Debt', 'settled'],
      ['Operating line', 'settled'],
      ['NAV', 'settled'],
    ]);
    expect(
      byId
        .get('equipment')
        ?.money.estimated.find((row) => row.label === 'Fleet resale'),
    ).toMatchObject({
      state: 'estimated',
      cents: 800_000,
      detail: 'Catalog condition value today; not a sale offer',
    });
    expect(
      byId
        .get('land')
        ?.money.estimated.find((row) => row.label === 'Grazing rent (annual)'),
    ).toMatchObject({ state: 'estimated', cents: 200_000 });
    expect(
      byId
        .get('people')
        ?.money.settled.find((row) => row.label === 'Labour penalties'),
    ).toMatchObject({ state: 'settled', cents: 12_000 });
  });

  test('attributes decisions by journal category and leaves the rest unattributed', () => {
    const recap = buildSeasonRecap(fullInput());
    const byId = new Map(
      recap.enterprises.map((enterprise) => [enterprise.id, enterprise]),
    );
    expect(byId.get('crops')?.decisions).toMatchObject({
      state: 'reported',
      value: '2 decisions',
      detail: '1 blocked · journal category "crops"',
    });
    expect(byId.get('animals')?.decisions).toMatchObject({
      state: 'reported',
      value: '1 decision',
      detail: '1 blocked · journal category "animals"',
    });
    expect(byId.get('finance')?.decisions).toMatchObject({
      state: 'reported',
      value: '1 decision',
      detail: '1 blocked · journal category "money"',
    });
    for (const id of ['apiary', 'equipment', 'land', 'people'] as const) {
      expect(byId.get(id)?.decisions.state).toBe('not reported');
      expect(byId.get(id)?.decisions.detail).toContain('does not split');
    }
  });

  test('reads apiary colonies and engine coverage from the served context', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          desks: {
            apiary: [
              { colonyId: 'H-1', honeyKg: 12, withdrawalActive: true },
              { colonyId: 'H-2', honeyKg: 4, withdrawalActive: false },
            ],
            domainCoverage: {
              rows: [
                {
                  domain: 'livestock',
                  active: true,
                  state: 'present',
                  note: 'herd state present',
                  tools: 3,
                  opportunities: 1,
                },
              ],
              activeCount: 1,
              toolsBasis: 'available tools by domain tag',
              unpublished: [],
            },
          },
        } as unknown as TurnContext,
      }),
    );
    const apiary = recap.enterprises.find((entry) => entry.id === 'apiary');
    expect(apiary?.rows.find((row) => row.label === 'Colonies')).toMatchObject({
      state: 'reported',
      value: '2',
      detail: '16 kg honey in store · 1 on a withdrawal',
    });
    const animals = recap.enterprises.find((entry) => entry.id === 'animals');
    expect(animals?.active).toBe(true);
    expect(
      animals?.rows.find((row) => row.label === 'Engine coverage')?.value,
    ).toBe('present · 3 tool(s) · 1 lever(s)');
  });

  test('lists spray gate breaches and carryover orders from the served context', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          desks: {
            sprayerHygiene: {
              labelCheckRows: [
                {
                  fieldId: 'F-1',
                  reasons: ['rate'],
                },
                {
                  fieldId: 'F-2',
                  reasons: [],
                },
              ],
            },
            carryover: {
              yearIndex: 1,
              day: 100,
              orders: [
                {
                  id: 'O-1',
                  status: 'open',
                  pausedDays: 0,
                  machineHoldRemainingDays: 0,
                  overdueDays: 2,
                  overdueBumps: 0,
                  bumpCap: 3,
                  autoCancelDays: 5,
                  windowOpen: true,
                },
              ],
              lifecycleAges: [],
            },
          },
        } as unknown as TurnContext,
      }),
    );
    const crops = recap.enterprises.find((entry) => entry.id === 'crops');
    expect(
      crops?.rows.find((row) => row.label === 'Spray compliance'),
    ).toMatchObject({
      state: 'reported',
      value: '1 of 2 field(s) breached a label gate',
    });
    const finance = recap.enterprises.find((entry) => entry.id === 'finance');
    expect(finance?.rows.find((row) => row.label === 'Carryover')).toMatchObject({
      state: 'reported',
      value: '1 order(s) · 1 window-open',
      detail: '1 overdue · 0 paused',
    });
  });

  test('keeps every enterprise when no context was kept, without inventing money', () => {
    const recap = buildSeasonRecap({ session: session() });
    expect(recap.enterprises.map((entry) => entry.id)).toEqual([
      'crops',
      'animals',
      'apiary',
      'equipment',
      'finance',
      'land',
      'people',
    ]);
    for (const enterprise of recap.enterprises) {
      expect(enterprise.rows.length).toBeLessThanOrEqual(6);
      expect(enterprise.decisions.state).toBe('not reported');
      for (const row of enterprise.money.settled) {
        expect(['settled', 'not reported']).toContain(row.state);
        if (row.state === 'not reported') expect(row.cents).toBeUndefined();
      }
      for (const row of enterprise.money.estimated) {
        expect(['estimated', 'not reported']).toContain(row.state);
        if (row.state === 'not reported') expect(row.cents).toBeUndefined();
      }
    }
    const apiary = recap.enterprises.find((entry) => entry.id === 'apiary');
    expect(apiary?.money.estimated[0]?.state).toBe('not reported');
  });

  test('renders every enterprise section in the dialog with settled and estimated money labels', () => {
    const recap = buildSeasonRecap(fullInput());
    const html = renderToStaticMarkup(
      createElement(SeasonRecap, {
        recap,
        onDismiss: () => {},
        onNewSeason: () => {},
      }),
    );
    expect(html).toContain('Enterprises');
    for (const label of [
      'Crops',
      'Animals',
      'Apiary',
      'Equipment',
      'Finance',
      'Land',
      'People',
    ]) {
      expect(html).toContain(`>${label}<`);
    }
    expect(html.match(/Money · settled/g)?.length ?? 0).toBeGreaterThanOrEqual(
      7,
    );
    expect(
      html.match(/Money · estimated/g)?.length ?? 0,
    ).toBeGreaterThanOrEqual(7);
  });

  test('labels an enterprise money row as estimated in the dialog', () => {
    const recap = buildSeasonRecap(
      fullInput({
        context: {
          ...context(),
          machines: [
            {
              machineId: 'M-1',
              name: 'Tractor',
              condition: 90,
              resaleValueCents: 600_000,
            },
          ],
        } as unknown as TurnContext,
      }),
    );
    const html = renderToStaticMarkup(
      createElement(SeasonRecap, {
        recap,
        onDismiss: () => {},
        onNewSeason: () => {},
      }),
    );
    expect(html).toContain('Fleet resale');
    expect(html).toContain('$6,000.00');
    expect(html).toContain('estimated');
    expect(html).toContain('Catalog condition value today; not a sale offer');
  });

  test('bounds the enterprise rows the dialog renders', () => {
    const recap = buildSeasonRecap(fullInput());
    const first = recap.enterprises[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    const padded = {
      ...first,
      rows: Array.from({ length: 10 }, (_, index) => ({
        label: `Evidence ${index}`,
        state: 'reported' as const,
        value: String(index),
      })),
    };
    const html = renderToStaticMarkup(
      createElement(SeasonRecap, {
        recap: { ...recap, enterprises: [padded] },
        onDismiss: () => {},
        onNewSeason: () => {},
      }),
    );
    expect(html).toContain('Evidence 5');
    expect(html).not.toContain('Evidence 6');
    expect(html).not.toContain('Evidence 9');
  });

  test('never claims a counterfactual the engine did not run', () => {
    const recap = buildSeasonRecap(fullInput());
    const text = recap.enterprises
      .flatMap((enterprise) => [
        enterprise.decisions,
        ...enterprise.money.settled,
        ...enterprise.money.estimated,
        ...enterprise.rows,
      ])
      .flatMap((row) => [row.label, row.value ?? '', row.detail ?? ''])
      .join(' ');
    expect(text).not.toMatch(/would have|could have|if you had|instead of/i);
  });
});

describe('seasonRecapDue', () => {
  test('opens only for a finished season', () => {
    expect(seasonRecapDue('completed')).toBe(true);
    for (const status of [
      'starting',
      'awaiting_turn',
      'dispatching',
      'paused',
      'failed',
      'stopped',
      undefined,
    ] as const) {
      expect(seasonRecapDue(status)).toBe(false);
    }
  });
});
