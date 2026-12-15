import type { FarmScoreView, SessionView, TurnContext } from '@/api/types.ts';
import { money, shortHash, titleCase } from '@/lib/format.ts';
import { fieldHistoryRow } from './crop-plan';
import { asRecord, qualityWord } from './format';
import { amendmentProfileViews, nutrientAdviceViews } from './input-plan';
import { explainCode, type JournalCategory } from './language.ts';
import { irrigationSettlement } from './water-plan';

// @lat: [[operator-dashboard#Web client#Game logic#Season recap]]
export type RecapRowState =
  'settled' | 'estimated' | 'reported' | 'not reported';

export interface RecapRow {
  readonly label: string;
  readonly state: RecapRowState;
  readonly value?: string;
  readonly cents?: number;
  readonly detail?: string;
}

export interface SeasonRecap {
  readonly summary: {
    readonly daysPlayed: RecapRow;
    readonly yearIndex: RecapRow;
    readonly finalPhase: RecapRow;
    readonly roundsUsed: RecapRow;
  };
  readonly money: {
    readonly settled: readonly RecapRow[];
    readonly estimated: readonly RecapRow[];
  };
  readonly score: {
    readonly total: RecapRow;
    readonly components: readonly RecapRow[];
    readonly gates: readonly RecapRow[];
  };
  readonly decisions: {
    readonly categories: readonly RecapRow[];
    readonly failures: readonly RecapRow[];
  };
  readonly weather: readonly RecapRow[];
  /** Nutrition, amendment, variety and irrigation evidence from the engine. */
  readonly inputs: readonly RecapRow[];
  /** Grid world, LOD, parity, cache and codec evidence, each pass/fail/unavailable. */
  readonly spatial: readonly RecapRow[];
  readonly next: readonly string[];
}

export interface SeasonRecapInput {
  readonly session: SessionView;
  readonly context?: TurnContext;
  readonly score?: FarmScoreView;
  readonly journal?: readonly {
    readonly category: string;
    readonly code: string;
    readonly day: number;
  }[];
}

export const NOT_REPORTED = 'not reported';

/**
 * Whether a session status warrants the season recap. Only a finished season -
 * the horizon reached or the farm bankrupt - is `completed`; failed, stopped
 * and paused sessions keep their own status and must never open the recap.
 */
export function seasonRecapDue(
  status: SessionView['status'] | undefined,
): boolean {
  return status === 'completed';
}

export const NEXT_STEPS = [
  'Start a new season',
  'Review the run report',
  'Try practice mode',
] as const;

const TOP_FAILURES = 3;
const NON_FAILURE_CODES: ReadonlySet<string> = new Set(['OK', 'QUEUED']);
const JOURNAL_CATEGORIES: readonly JournalCategory[] = [
  'crops',
  'animals',
  'money',
  'other',
];

function notReported(label: string, detail?: string): RecapRow {
  return {
    label,
    state: 'not reported',
    ...(detail === undefined ? {} : { detail }),
  };
}

function moneyRow(
  label: string,
  cents: number | undefined,
  state: 'settled' | 'estimated',
): RecapRow {
  if (cents === undefined || !Number.isFinite(cents)) return notReported(label);
  return {
    label,
    state,
    cents,
    value: money(cents),
    ...(state === 'estimated'
      ? { detail: 'Projection, not settled cash' }
      : {}),
  };
}

function sumDefined(
  ...values: readonly (number | undefined)[]
): number | undefined {
  const defined = values.filter(
    (value): value is number => value !== undefined && Number.isFinite(value),
  );
  if (defined.length === 0) return undefined;
  return defined.reduce((total, value) => total + value, 0);
}

function summaryRows(
  session: SessionView,
  context: TurnContext | undefined,
): SeasonRecap['summary'] {
  const budget = context?.roundBudget;
  return {
    daysPlayed: {
      label: 'Days played',
      state: 'reported',
      value: `${session.day} of ${session.horizonDays} days`,
    },
    yearIndex: {
      label: 'Year',
      state: 'reported',
      value: `Year ${session.yearIndex + 1}`,
      detail: `Index ${session.yearIndex}`,
    },
    finalPhase: {
      label: 'Final phase',
      state: 'reported',
      value: titleCase(session.phase),
    },
    roundsUsed:
      budget === undefined
        ? notReported('Rounds used', 'The round budget was not loaded.')
        : {
            label: 'Rounds used',
            state: 'reported',
            value: `${budget.used} of ${budget.max} rounds`,
            detail: `${budget.left} left this phase`,
          },
  };
}

function moneyRows(
  session: SessionView,
  context: TurnContext | undefined,
  score: FarmScoreView | undefined,
): SeasonRecap['money'] {
  const finance = context?.finance;
  const terminal = score?.terminal;
  const herdCents =
    terminal === undefined
      ? undefined
      : sumDefined(terminal['livestock'], terminal['apiary']);
  const settled: RecapRow[] = [
    moneyRow('Cash', finance?.cashCents ?? session.cashCents, 'settled'),
    moneyRow('Debt', finance?.debtCents ?? session.debtCents, 'settled'),
    moneyRow('Operating line', finance?.operatingLineCents, 'settled'),
    moneyRow('NAV', finance?.navCents ?? session.navCents, 'settled'),
  ];
  const estimated: RecapRow[] = [
    moneyRow('Herd value', herdCents, 'estimated'),
    moneyRow('Growing crops', terminal?.['growingCrops'], 'estimated'),
    moneyRow('Inventory', terminal?.['inventory'], 'estimated'),
  ];
  // Business attribution: only lines whose desk slice was actually served.
  // A missing slice is omitted rather than shown as a zero.
  const tax = context?.desks?.tax;
  if (tax !== undefined) {
    settled.push(moneyRow('Tax prepaid', tax.prepaidCents, 'settled'));
    estimated.push({
      ...moneyRow('Tax balance due', tax.balanceDueCents, 'estimated'),
      detail: 'Engine year-to-date figure; not a filed return',
    });
  }
  const labour = context?.desks?.labour;
  if (labour !== undefined) {
    settled.push(
      moneyRow('Labour penalties', labour.assessedPenaltyCents, 'settled'),
    );
    if (labour.reserveBondCents > 0) {
      settled.push(
        moneyRow('Labour reserve bond', labour.reserveBondCents, 'settled'),
      );
    }
  }
  const lender = context?.desks?.lender;
  if (lender !== undefined) {
    estimated.push({
      ...moneyRow('Borrowing base', lender.advanceCents, 'estimated'),
      detail: 'Lender advance on pledged collateral; not cash in hand',
    });
  }
  const pasture = context?.desks?.pasture;
  if (pasture !== undefined) {
    const grazingRentCents = pasture.leases.reduce(
      (total, lease) => total + lease.annualRentCents,
      0,
    );
    estimated.push({
      ...moneyRow('Grazing rent (annual)', grazingRentCents, 'estimated'),
      detail: 'Contracted annual rent across grazing leases; not posted rent',
    });
  }
  return { settled, estimated };
}

function scoreRows(score: FarmScoreView | undefined): SeasonRecap['score'] {
  const terminal = score?.terminal;
  const totalCents = terminal?.['total'];
  const total =
    score === undefined || totalCents === undefined
      ? notReported('Total score', 'The run report was not available.')
      : {
          label: 'Total score',
          state: 'reported' as const,
          cents: totalCents,
          value: money(totalCents),
          detail: 'Terminal NAV, the ranking basis',
        };
  if (score === undefined) {
    return {
      total,
      components: [notReported('Rank components')],
      gates: [notReported('Outcome'), notReported('Profitable gate')],
    };
  }
  const components: RecapRow[] = [
    {
      label: 'Profit',
      state: 'reported',
      cents: score.profitCents,
      value: money(score.profitCents),
    },
  ];
  const openingTotal = score.opening['total'];
  components.push(
    openingTotal === undefined
      ? notReported('Opening NAV')
      : {
          label: 'Opening NAV',
          state: 'reported',
          cents: openingTotal,
          value: money(openingTotal),
        },
  );
  for (const [key, value] of Object.entries(terminal ?? {}).sort(
    ([left], [right]) => left.localeCompare(right),
  )) {
    if (key === 'total') continue;
    components.push({
      label: titleCase(key),
      state: 'reported',
      cents: value,
      value: money(value),
    });
  }
  return {
    total,
    components,
    gates: [
      {
        label: 'Outcome',
        state: 'reported',
        value: titleCase(score.outcome),
      },
      {
        label: 'Profitable',
        state: 'reported',
        value: score.profitable ? 'Yes' : 'No',
        detail: score.profitable ? 'Profit gate passed' : 'Profit gate failed',
      },
    ],
  };
}

function decisionRows(
  journal: SeasonRecapInput['journal'],
): SeasonRecap['decisions'] {
  if (journal === undefined) {
    return {
      categories: JOURNAL_CATEGORIES.map((category) =>
        notReported(titleCase(category)),
      ),
      failures: [notReported('Failure codes')],
    };
  }
  const counts = new Map<string, number>();
  for (const entry of journal) {
    counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
  }
  const extraCategories = [...counts.keys()]
    .filter(
      (category) => !JOURNAL_CATEGORIES.includes(category as JournalCategory),
    )
    .sort();
  const categories = [...JOURNAL_CATEGORIES, ...extraCategories].map(
    (category) => {
      const count = counts.get(category) ?? 0;
      return {
        label: titleCase(category),
        state: 'reported' as const,
        value: `${count} decision${count === 1 ? '' : 's'}`,
      };
    },
  );
  const failures = new Map<string, number>();
  for (const entry of journal) {
    if (NON_FAILURE_CODES.has(entry.code)) continue;
    failures.set(entry.code, (failures.get(entry.code) ?? 0) + 1);
  }
  const top = [...failures.entries()]
    .sort(
      ([leftCode, leftCount], [rightCode, rightCount]) =>
        rightCount - leftCount || leftCode.localeCompare(rightCode),
    )
    .slice(0, TOP_FAILURES);
  return {
    categories,
    failures:
      top.length === 0
        ? [
            {
              label: 'Failure codes',
              state: 'reported',
              value: 'None logged',
            },
          ]
        : top.map(([code, count]) => ({
            label: code,
            state: 'reported' as const,
            value: `${count}×`,
            detail: explainCode(code),
          })),
  };
}

/**
 * Weather block: realized season rain, its gap to the regional normal and the
 * regime at close, read from the same field/weather projection the event cards
 * use. A value the engine does not publish is reported as missing, never zero.
 */
function weatherRows(context: TurnContext | undefined): readonly RecapRow[] {
  const fields = (context?.fields ?? []).map(asRecord);
  const rain = fields
    .map((field) => field['seasonPrecipMm'])
    .filter((value): value is number => typeof value === 'number');
  const gaps = fields
    .map((field) => field['seasonAnchorGapMm'])
    .filter((value): value is number => typeof value === 'number');
  const today = asRecord(context?.weather?.today);
  const run = asRecord(today['forecastBand']);
  const heatDome = asRecord(today['heatDome']);
  const rows: RecapRow[] = [];
  rows.push(
    rain.length === 0
      ? notReported('Season rain', 'No field reported a season total.')
      : {
          label: 'Season rain',
          state: 'reported',
          value: `${Math.round(Math.max(...rain) * 10) / 10} mm`,
          detail: 'Realized on the fields',
        },
  );
  const gap = gaps[0];
  rows.push(
    gap === undefined
      ? notReported('Gap to regional normal')
      : {
          label: 'Gap to regional normal',
          state: 'reported',
          value:
            gap >= 0
              ? `${Math.round(gap * 10) / 10} mm ahead`
              : `${Math.round(-gap * 10) / 10} mm behind`,
          detail: 'Estimate against a regional average, not a forecast',
        },
  );
  const regime = run['regime'];
  rows.push(
    typeof regime === 'string'
      ? {
          label: 'Regime at close',
          state: 'reported',
          value: titleCase(regime),
        }
      : notReported('Regime at close'),
  );
  rows.push(
    heatDome['armed'] === undefined
      ? notReported('Heat dome')
      : {
          label: 'Heat dome',
          state: 'reported',
          value: heatDome['armed'] === true ? 'Armed' : 'Not armed',
          detail:
            typeof heatDome['hotDayStreak'] === 'number'
              ? `${heatDome['hotDayStreak']} hot day streak`
              : undefined,
        },
  );
  return rows;
}

/**
 * Input evidence: what the engine published about nutrition, amendments,
 * varieties and irrigation. Each line names the input; a value the projection
 * does not carry is reported missing rather than reconstructed from the
 * scripted ideal.
 */
function inputRows(context: TurnContext | undefined): readonly RecapRow[] {
  if (context === undefined) {
    return [
      notReported('Nutrition', 'No turn context was kept for this run.'),
      notReported('Amendments'),
      notReported('Variety performance'),
      notReported('Irrigation'),
    ];
  }
  const rows: RecapRow[] = [];
  const fields = context.fields ?? [];
  for (const advice of nutrientAdviceViews(fields)) {
    const n = advice.soilNitrogenLbAc;
    const credit = advice.credits?.totalLbAc;
    const limiting = advice.limitingNutrient;
    const read =
      limiting === 'phosphorus'
        ? advice.phosphorus
        : limiting === 'potassium'
          ? advice.potassium
          : advice.nitrogen;
    const value = [
      n === undefined ? undefined : `Soil N ${n} lb/ac`,
      credit === undefined ? undefined : `credit ${credit} lb/ac`,
      read?.uptakeFraction === undefined
        ? undefined
        : `${Math.round(read.uptakeFraction * 100)}% uptake${limiting === undefined ? '' : ` (${limiting} limiting)`}`,
    ]
      .filter((part): part is string => part !== undefined)
      .join(' · ');
    rows.push(
      value.length === 0
        ? notReported(`Nutrition · ${advice.id}`)
        : {
            label: `Nutrition · ${advice.id}`,
            state: 'reported',
            value,
            detail:
              'Advisory projection: yield response and retention are not published per field.',
          },
    );
  }
  for (const amendment of amendmentProfileViews(fields)) {
    const history = fieldHistoryRow(
      context.desks?.crop?.fieldHistory,
      amendment.fieldId,
    );
    const yields = (history?.seasonRows ?? [])
      .flatMap((season) =>
        season.yieldPerAcre === undefined ? [] : [season.yieldPerAcre],
      )
      .slice(-5);
    const average =
      yields.length === 0
        ? undefined
        : Math.round(
            (yields.reduce((sum, yieldValue) => sum + yieldValue, 0) /
              yields.length) *
              10,
          ) / 10;
    const value = [
      amendment.uptakeFactor === undefined
        ? undefined
        : `uptake ×${amendment.uptakeFactor}`,
      amendment.waterFactor === undefined
        ? undefined
        : `water ×${amendment.waterFactor}`,
      amendment.nitrogenCreditKgHa === undefined ||
      amendment.nitrogenCreditKgHa <= 0
        ? undefined
        : `N ${amendment.nitrogenCreditKgHa} kg/ha`,
      average === undefined
        ? undefined
        : `avg yield ${average} (${yields.length} season${yields.length === 1 ? '' : 's'})`,
    ]
      .filter((part): part is string => part !== undefined)
      .join(' · ');
    rows.push(
      value.length === 0
        ? notReported(`Amendments · ${amendment.fieldId}`)
        : {
            label: `Amendments · ${amendment.fieldId}`,
            state: 'reported',
            value,
            detail:
              'Factors the engine applies; the share of any yield change they caused is not published.',
          },
    );
  }
  for (const irrigation of irrigationSettlement(fields)) {
    rows.push(
      irrigation.events === 0
        ? {
            label: `Irrigation · ${irrigation.fieldId}`,
            state: 'reported',
            value: 'No settled pass this crop year',
          }
        : {
            label: `Irrigation · ${irrigation.fieldId}`,
            state: 'reported',
            value: `${irrigation.volumeMl} ML · ${irrigation.energyKwh} kWh · ${money(irrigation.costCents)}`,
            detail: `Settled across ${irrigation.events} pass${irrigation.events === 1 ? '' : 'es'}${irrigation.lastDay === undefined ? '' : `; last on day ${irrigation.lastDay}`}.`,
          },
    );
  }
  rows.push(
    notReported(
      'Variety performance',
      'Variety ids and per-variety yields are not published to the dashboard.',
    ),
  );
  const pasture = context.desks?.pasture;
  if (pasture !== undefined) {
    rows.push({
      label: 'Pasture',
      state: 'reported',
      value: `${pasture.pastureAcres} acres · ${pasture.paddocks.length} paddock(s) · ${pasture.stocking.length} herd(s)`,
      detail: `1 AUM = ${pasture.acresPerAum} acre(s) at sustainable stocking.`,
    });
    const overstocked = pasture.stocking.filter((row) => row.overstocked);
    rows.push(
      overstocked.length === 0
        ? {
            label: 'Stocking',
            state: 'reported',
            value: 'Every herd is within the sustainable band',
          }
        : {
            label: 'Stocking',
            state: 'reported',
            value: `${overstocked.length} herd(s) over the band: ${overstocked
              .map((row) => row.herdId)
              .join(', ')}`,
            detail:
              'Condition loss and mortality under overstocking are engine-priced; the season attributes them here.',
          },
    );
    const reserve = pasture.reserve;
    rows.push(
      reserve === undefined
        ? notReported(
            'Forage reserve',
            'No grazing reserve was published for this run.',
          )
        : {
            label: 'Forage reserve',
            state: 'reported',
            value: `${reserve.estimatedHayKg} kg hay · silage ${reserve.silageQualityScore}/100`,
            detail: `Basis: ${reserve.basis}`,
          },
    );
    rows.push(
      notReported(
        'Per-field intake',
        'The livestock tick returns one herd total, not the split across fields, so intake per field is not shown.',
      ),
    );
  }
  return rows;
}

/**
 * Spatial evidence: world identity and cache from the server projection, LOD
 * and shard-parity events from the notice feed, each row pass, fail or
 * unavailable. A capped notice slice is disclosed rather than read as silence.
 */
function spatialRows(context: TurnContext | undefined): readonly RecapRow[] {
  const spatial = context?.spatial;
  if (spatial === undefined) {
    return [
      notReported(
        'Grid world',
        'No spatial telemetry in this observation; open get_grid_status.',
      ),
      notReported('LOD'),
      notReported('Sharded parity'),
      notReported('Roll-up cache'),
      notReported(
        'Codec verification',
        'No codec name, version or verdict is published to the dashboard.',
      ),
    ];
  }
  const fields = spatial.fields;
  const degraded = fields.filter((field) => field.lodDegraded === true);
  const checksummed = fields.filter((field) => field.checksum !== undefined);
  const notices = context?.notices ?? [];
  const lodNotices = notices.filter(
    (notice) => notice.code === 'GRID_LOD_DOWNGRADE',
  );
  const parityNotices = notices.filter(
    (notice) => notice.code === 'GRID_SHARD_PARITY',
  );
  const capped = (context?.noticesDropped ?? 0) > 0;
  const closed = fields.filter((field) => field.qDay !== undefined);
  const settled = closed.filter((field) => field.qualitySource === 'settled');
  const stripFields = fields.filter((field) => field.strips !== undefined);
  const stripFailures = fields.filter(
    (field) => field.stripsReconcile === false,
  );
  const neutralZones = stripFields.flatMap((field) =>
    (field.strips ?? []).filter((zone) => zone.neutral),
  );
  const nutrientZones = fields.filter(
    (field) => field.nutrientQByZone !== undefined,
  );
  return [
    {
      label: 'Grid world',
      state: 'reported',
      value: 'not reported',
      detail:
        spatial.worldScope === undefined
          ? 'GridWorld carries no id and no roll-up cache scope was published.'
          : `GridWorld carries no id; the roll-up cache scope is ${spatial.worldScope}.`,
    },
    {
      label: 'Roll-up cache',
      state: 'reported',
      value:
        spatial.cacheVersion === undefined
          ? 'not reported'
          : `v${spatial.cacheVersion}`,
      detail: `${spatial.cacheBumps ?? 0} invalidation(s)${
        spatial.lastBumpReason === undefined
          ? ''
          : ` · last ${spatial.lastBumpReason}`
      }`,
    },
    {
      label: 'Field checksums',
      state: 'reported',
      value: `${checksummed.length} of ${fields.length} field(s)`,
      detail: checksummed
        .slice(0, 3)
        .map((field) => `${field.fieldId} ${shortHash(field.checksum ?? '')}`)
        .join(' · '),
    },
    {
      label: 'LOD',
      state: 'reported',
      value: degraded.length === 0 ? 'pass' : 'fail',
      detail:
        degraded.length === 0
          ? `${lodNotices.length} downgrade notice(s); every live field is at its requested cell size.`
          : `${degraded.length} field(s) degraded: ${degraded
              .map((field) => field.fieldId)
              .join(', ')}`,
    },
    {
      label: 'Sharded parity',
      state: 'reported',
      value:
        parityNotices.length > 0
          ? 'reported'
          : capped
            ? 'unavailable'
            : 'no event',
      detail:
        parityNotices[0]?.message ??
        (capped
          ? `The notice slice was capped (${context?.noticesDropped ?? 0} dropped), so a parity event may be outside it.`
          : 'No parity event was recorded this season.'),
    },
    {
      label: 'Day close',
      state: closed.length === 0 ? 'not reported' : 'reported',
      ...(closed.length === 0
        ? {
            detail:
              'No day has closed on this grid yet; quality settles at Night.',
          }
        : {
            value:
              settled.length === closed.length ? 'pass' : 'diagnostic only',
            detail: `${closed
              .slice(0, 3)
              .map(
                (field) =>
                  `${field.fieldId} ${qualityWord(field.qDay ?? 0)} ${(field.qDay ?? 0).toFixed(2)}`,
              )
              .join(' · ')}${settled.length === closed.length ? '' : ' - some values are last-tick stats, not the settled seam'} · channel means are not published`,
          }),
    },
    {
      label: 'Zone strips',
      state: stripFields.length === 0 ? 'not reported' : 'reported',
      ...(stripFields.length === 0
        ? {
            detail:
              'No live grid has allocated strips; strips appear with the first Night tick.',
          }
        : {
            value: stripFailures.length === 0 ? 'pass' : 'fail',
            detail: `${stripFields.length} field(s) with strips${
              neutralZones.length === 0
                ? ''
                : ` · ${neutralZones.length} zone(s) with no cells (neutral)`
            }${stripFailures.length === 0 ? '' : ` · ${stripFailures.map((field) => field.fieldId).join(', ')} do not reconcile`}`,
          }),
    },
    {
      label: 'Layer inventory',
      state:
        spatial.layers === undefined ? 'not reported' : 'reported',
      ...(spatial.layers === undefined
        ? { detail: 'The observation published no layer names.' }
        : {
            value: `${spatial.layers.length} name(s)${
              spatial.liveChecksum === undefined
                ? ''
                : ` · checksum ${shortHash(spatial.liveChecksum)}`
            }`,
            detail: `The memory estimate counts ${spatial.estimateLayers ?? '?'} arrays for ${spatial.namedLayers ?? '?'} named layers and channels - a deliberate divergence, not an error.`,
          }),
    },
    {
      label: 'Burn threshold',
      state:
        spatial.burnThresholds === undefined ? 'not reported' : 'reported',
      ...(spatial.burnThresholds === undefined
        ? { detail: 'No burn threshold table was published.' }
        : {
            value: `${spatial.burnThresholds.length} rule(s) · per cell`,
            detail: `${nutrientZones.length} field(s) publish burn-adjusted nutrient quality; ${
              nutrientZones.length === 0
                ? 'the per-cell burn summary itself is not published'
                : 'a low zone value is a burn signal'
            }.`,
          }),
    },
    notReported(
      'Codec verification',
      'No codec name, version or verification verdict is published to the dashboard.',
    ),
  ];
}

export function buildSeasonRecap(input: SeasonRecapInput): SeasonRecap {
  const { session, context, score, journal } = input;
  return {
    summary: summaryRows(session, context),
    money: moneyRows(session, context, score),
    score: scoreRows(score),
    decisions: decisionRows(journal),
    weather: weatherRows(context),
    inputs: inputRows(context),
    spatial: spatialRows(context),
    next: [...NEXT_STEPS],
  };
}
