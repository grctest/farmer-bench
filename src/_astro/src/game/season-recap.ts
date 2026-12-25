import { isDefined, mean, sort, sumBy } from 'remeda';
import type { FarmScoreView, SessionView, TurnContext } from '@/api/types.ts';
import { money, shortHash, titleCase } from '@/lib/format.ts';
import { fieldHistoryRow } from './crop-plan';
import { fieldEntityLabel, toolCapabilityLabel } from './entity-label';
import { asRecord, qualityWord } from './format';
import { amendmentProfileViews, nutrientAdviceViews } from './input-plan';
import { explainCode, type JournalCategory } from './language.ts';
import { irrigationSettlement } from './water-plan';

// @lat: [[web-client#Web client#Game logic#Season recap]]
export type RecapRowState =
  | 'settled'
  | 'estimated'
  | 'reported'
  | 'not reported';

export interface RecapRow {
  readonly label: string;
  readonly state: RecapRowState;
  readonly value?: string;
  readonly cents?: number;
  readonly detail?: string;
}

/** The enterprises a season recap breaks out, in a fixed display order. */
export type EnterpriseId =
  | 'crops'
  | 'animals'
  | 'apiary'
  | 'equipment'
  | 'finance'
  | 'land'
  | 'people';

/**
 * One enterprise's slice of the recap: engine activation when it was
 * published, settled versus estimated money, the decisions the journal
 * attributed to it, and bounded evidence rows. Every figure comes from the
 * turn context; an absent value is `not reported`, never zero, and no row
 * claims what a different choice would have earned because the engine did not
 * run that counterfactual.
 */
export interface EnterpriseRecap {
  readonly id: EnterpriseId;
  readonly label: string;
  /** Engine activation from the domain coverage matrix, when published. */
  readonly active?: boolean;
  readonly money: {
    readonly settled: readonly RecapRow[];
    readonly estimated: readonly RecapRow[];
  };
  readonly decisions: RecapRow;
  readonly rows: readonly RecapRow[];
}

// @lat: [[web-client#Web client#Components#Season recap dialog]]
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
  /** Self-checks: every money value finite and the NAV split reconciled. */
  readonly checks: readonly RecapRow[];
  /** Per-enterprise money, decisions and bounded evidence from the turn context. */
  readonly enterprises: readonly EnterpriseRecap[];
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
  return sumBy(defined, (value) => value);
}

/**
 * One terminal-NAV component by key, or undefined when the run report did not
 * publish it. The score breakdown is the engine's own valuation, so this never
 * estimates a number the report omitted.
 */
function terminalNavComponent(
  score: FarmScoreView | undefined,
  keys: readonly string[],
): { readonly cents: number; readonly keys: readonly string[] } | undefined {
  const terminal = score?.terminal;
  if (terminal === undefined) return undefined;
  const present = keys.filter((key) => terminal[key] !== undefined);
  const cents = sumDefined(...present.map((key) => terminal[key]));
  if (cents === undefined) return undefined;
  return { cents, keys: present };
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
            detail: `${budget.left} left this phase · tick ${context?.builtAt?.tick ?? 'not reported'} · season tick target not published`,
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
  const ledger = context?.desks?.ledger;
  if (ledger !== undefined) {
    settled.push({
      ...moneyRow('Ledger cash', ledger.cashOnHandCents, 'settled'),
      detail: `${ledger.postingTotal} posting(s) · book ${money(ledger.cashAccountCents)} · as of day ${ledger.asOfDay}${ledger.closed ? ' · closed' : ''}`,
    });
  }
  const lender = context?.desks?.lender;
  if (lender !== undefined) {
    estimated.push({
      ...moneyRow('Borrowing base', lender.advanceCents, 'estimated'),
      detail: 'Lender advance on pledged collateral; not cash in hand',
    });
  }
  const incidents = context?.desks?.incidents ?? [];
  if (incidents.length > 0) {
    const responseCost = sumDefined(
      ...incidents.flatMap((incident) =>
        (incident.remainingActionOptions ?? []).map((option) => option.costCents),
      ),
    );
    const lossPerDay = sumDefined(
      ...incidents.map((incident) => incident.lossPerDayCents),
    );
    if (responseCost !== undefined) {
      estimated.push({
        ...moneyRow('Incident response cost', responseCost, 'estimated'),
        detail: `${incidents.length} open incident(s); the engine charges this when you respond`,
      });
    }
    if (lossPerDay !== undefined) {
      estimated.push({
        ...moneyRow('Incident loss per day', lossPerDay, 'estimated'),
        detail: 'Daily loss while each incident stays open',
      });
    }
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
  const top = sort(
    [...failures.entries()],
    ([leftCode, leftCount], [rightCode, rightCount]) =>
      rightCount - leftCount || leftCode.localeCompare(rightCode),
  ).slice(0, TOP_FAILURES);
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
function weatherRows(
  context: TurnContext | undefined,
  journal: SeasonRecapInput['journal'],
): readonly RecapRow[] {
  const fields = (context?.fields ?? []).map(asRecord);
  const measured = fields.flatMap((field) => {
    const rain = field['seasonPrecipMm'];
    if (typeof rain !== 'number' || !Number.isFinite(rain)) return [];
    const gap = field['seasonAnchorGapMm'];
    return [
      {
        rain,
        ...(typeof gap === 'number' && Number.isFinite(gap) ? { gap } : {}),
      },
    ];
  });
  const gaps = measured.flatMap((entry) =>
    entry.gap === undefined ? [] : [entry.gap],
  );
  const today = asRecord(context?.weather?.today);
  const run = asRecord(today['forecastBand']);
  const heatDome = asRecord(today['heatDome']);
  const rows: RecapRow[] = [];
  const maxRain =
    measured.length === 0
      ? undefined
      : Math.max(...measured.map((entry) => entry.rain));
  const minRain =
    measured.length === 0
      ? undefined
      : Math.min(...measured.map((entry) => entry.rain));
  const spread =
    maxRain !== undefined &&
    minRain !== undefined &&
    Math.abs(maxRain - minRain) > 0.05;
  rows.push(
    maxRain === undefined || minRain === undefined
      ? notReported('Season rain', 'No field reported a season total.')
      : {
          label: 'Season rain',
          state: 'reported',
          value: spread
            ? `${Math.round(minRain * 10) / 10}-${Math.round(maxRain * 10) / 10} mm`
            : `${Math.round(maxRain * 10) / 10} mm`,
          detail: spread
            ? `Range across ${measured.length} fields; the gap below belongs to the wettest field`
            : 'Realized on the fields',
        },
  );
  const gap =
    measured.find(
      (entry) => entry.rain === maxRain && entry.gap !== undefined,
    )?.gap ?? gaps[0];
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
  // Cold exposure is attributed from the journal's own cold-stress codes, so
  // the recap names the events and their guidance instead of staying silent.
  const coldEntries = (journal ?? []).filter((entry) =>
    /COLD/i.test(entry.code),
  );
  // No journal is not the same as no cold: without one the row is left out
  // rather than claiming a season was cold-free when nothing was recorded.
  if (journal !== undefined) {
    if (coldEntries.length === 0) {
      rows.push({
        label: 'Cold exposure',
        state: 'reported',
        value: 'No cold-stress entries this season',
      });
    } else {
      const byCode = new Map<string, number>();
      for (const entry of coldEntries) {
        byCode.set(entry.code, (byCode.get(entry.code) ?? 0) + 1);
      }
      const [firstCode] = [...byCode.keys()].sort();
      rows.push({
        label: 'Cold exposure',
        state: 'reported',
        value: `${coldEntries.length} cold event${coldEntries.length === 1 ? '' : 's'} · ${byCode.size} code${byCode.size === 1 ? '' : 's'}`,
        detail: `${[...byCode.entries()]
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([code, count]) => `${code} ×${count}`)
          .join(' · ')}${firstCode === undefined ? '' : ` · ${explainCode(firstCode)}`}`,
      });
    }
  }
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
      .filter(isDefined)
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
        : Math.round((mean(yields) ?? 0) * 10) / 10;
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
      .filter(isDefined)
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
          ? `${parityNotices.length} event(s)`
          : capped
            ? 'unavailable'
            : 'no event',
      detail:
        parityNotices.length > 1
          ? `first: ${parityNotices[0]?.message} (day ${parityNotices[0]?.day}) · latest: ${parityNotices[parityNotices.length - 1]?.message} (day ${parityNotices[parityNotices.length - 1]?.day})`
          : parityNotices[0] !== undefined
            ? `${parityNotices[0].message} (day ${parityNotices[0].day})`
            : capped
              ? `The notice slice was capped (${context?.noticesDropped ?? 0} dropped), so a parity event may be outside it.`
              : 'No parity event was recorded this season.',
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
              .join(
                ' · ',
              )}${settled.length === closed.length ? '' : ' - some values are last-tick stats, not the settled seam'} · channel means are not published`,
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
      state: spatial.layers === undefined ? 'not reported' : 'reported',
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
      state: spatial.burnThresholds === undefined ? 'not reported' : 'reported',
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

/**
 * Per-enterprise recap. Each section is derived only from the served turn
 * context (plus the bounded journal categories the run persisted). A money
 * line is settled or estimated and says which; a figure the context does not
 * publish is `not reported`. No row describes what a different choice would
 * have earned, because the engine did not run that counterfactual.
 */
const MAX_ENTERPRISE_ROWS = 6;

const ENTERPRISE_ORDER: readonly {
  readonly id: EnterpriseId;
  readonly label: string;
  /** Matching engine domain in the coverage matrix, when one exists. */
  readonly domain?: string;
}[] = [
  { id: 'crops', label: 'Crops' },
  { id: 'animals', label: 'Animals', domain: 'livestock' },
  { id: 'apiary', label: 'Apiary', domain: 'apiary' },
  { id: 'equipment', label: 'Equipment', domain: 'machinery' },
  { id: 'finance', label: 'Finance' },
  { id: 'land', label: 'Land' },
  { id: 'people', label: 'People' },
];

/**
 * Journal category that carries an enterprise's decisions. The journal only
 * splits crops, animals, money and other, so any other enterprise is honestly
 * unattributed instead of being guessed from a tool name.
 */
const ENTERPRISE_JOURNAL_CATEGORY: Partial<
  Record<EnterpriseId, JournalCategory>
> = {
  crops: 'crops',
  animals: 'animals',
  finance: 'money',
};

function domainCoverageEntry(
  context: TurnContext | undefined,
  domain: string,
): { readonly active: boolean; readonly row: RecapRow } | undefined {
  const coverage = context?.desks?.domainCoverage;
  const row = coverage?.rows.find((entry) => entry.domain === domain);
  if (row === undefined) return undefined;
  const evidence = `${row.tools} tool(s) · ${row.opportunities} lever(s)`;
  // Only a domain whose state evidence is actually present counts as reported;
  // an inactive or misconfigured domain must not read as a neutral success.
  const reported = row.active && row.state === 'present';
  return {
    active: row.active,
    row: reported
      ? {
          label: 'Engine coverage',
          state: 'reported',
          value: `${row.state} · ${evidence}`,
          detail: `${row.note} · basis: ${coverage?.toolsBasis ?? 'not published'}`,
        }
      : {
          label: 'Engine coverage',
          state: 'not reported',
          detail: `Engine ${row.active ? row.state : 'inactive'}; ${evidence}. ${row.note}`,
        },
  };
}

function enterpriseDecisionRow(
  id: EnterpriseId,
  journal: SeasonRecapInput['journal'],
): RecapRow {
  const category = ENTERPRISE_JOURNAL_CATEGORY[id];
  if (category === undefined) {
    return notReported(
      'Decisions',
      'The journal groups decisions by crops, animals, money and other, so it does not split this enterprise. Unattributed decisions stay under Other.',
    );
  }
  if (journal === undefined) return notReported('Decisions', 'No journal was kept for this run.');
  const entries = journal.filter((entry) => entry.category === category);
  const blocked = entries.filter(
    (entry) => !NON_FAILURE_CODES.has(entry.code),
  ).length;
  return {
    label: 'Decisions',
    state: 'reported',
    value: `${entries.length} decision${entries.length === 1 ? '' : 's'}`,
    detail: `${blocked} blocked · journal category "${category}"`,
  };
}

function enterpriseMoney(
  label: string,
  settled: readonly RecapRow[],
  estimated: readonly RecapRow[],
): EnterpriseRecap['money'] {
  return {
    settled:
      settled.length === 0
        ? [
            notReported(
              'Settled money',
              `No settled amount for ${label} is published in this turn context.`,
            ),
          ]
        : settled,
    estimated:
      estimated.length === 0
        ? [
            notReported(
              'Estimated money',
              `No estimate for ${label} is published in this turn context.`,
            ),
          ]
        : estimated,
  };
}

function enterpriseRecap(
  id: EnterpriseId,
  context: TurnContext | undefined,
  journal: SeasonRecapInput['journal'],
  score: FarmScoreView | undefined,
): EnterpriseRecap {
  const spec = ENTERPRISE_ORDER.find((entry) => entry.id === id);
  const label = spec?.label ?? titleCase(id);
  const coverage =
    spec?.domain === undefined
      ? undefined
      : domainCoverageEntry(context, spec.domain);
  const rows: RecapRow[] = [];
  const settled: RecapRow[] = [];
  const estimated: RecapRow[] = [];
  switch (id) {
    case 'crops': {
      const fields = (context?.fields ?? []).map(asRecord);
      const acres = fields
        .map((field) => field['acres'])
        .filter(
          (value): value is number =>
            typeof value === 'number' && Number.isFinite(value),
        );
      const totalAcres =
        acres.length === 0 ? undefined : sumBy(acres, (value) => value);
      const irrigation = irrigationSettlement(fields);
      const irrigationCents = sumDefined(
        ...irrigation.map((entry) => entry.costCents),
      );
      const irrigationEvents = irrigation.reduce(
        (total, entry) => total + entry.events,
        0,
      );
      rows.push(
        fields.length === 0
          ? notReported(
              'Fields',
              'No field records were served in this turn context.',
            )
          : {
              label: 'Fields',
              state: 'reported',
              value: `${fields.length} field${fields.length === 1 ? '' : 's'}`,
              ...(totalAcres === undefined
                ? {}
                : { detail: `${totalAcres} acre(s) reported across them` }),
            },
      );
      const history = context?.desks?.crop?.fieldHistory;
      if (history !== undefined) {
        // Compare each field's latest recorded yield with its own earlier
        // seasons; a field without two seasons says so instead of implying 0.
        const comparisons = history.flatMap((field) => {
          const yields = field.seasons
            .flatMap((season) =>
              typeof season.yieldPerAcre === 'number'
                ? [
                    {
                      cropId: season.cropId,
                      yearIndex: season.yearIndex,
                      yieldPerAcre: season.yieldPerAcre,
                    },
                  ]
                : [],
            )
            .sort((left, right) => left.yearIndex - right.yearIndex);
          if (yields.length < 2) return [];
          const latest = yields[yields.length - 1];
          const prior = yields.slice(0, -1);
          const average = mean(prior.map((season) => season.yieldPerAcre));
          if (latest === undefined || average === undefined) return [];
          return [
            `${fieldEntityLabel({ fieldId: field.fieldId, crop: latest.cropId })}: ${Math.round(latest.yieldPerAcre * 10) / 10} vs ${Math.round(average * 10) / 10} bu/ac own prior avg (${prior.length} season${prior.length === 1 ? '' : 's'})`,
          ];
        });
        rows.push({
          label: 'Field history',
          state: 'reported',
          value: `${history.length} field(s) with season records`,
          detail:
            comparisons.length === 0
              ? 'No field has two recorded seasons yet, so no harvest comparison can be drawn.'
              : comparisons.slice(0, 3).join(' · '),
        });
      }
      const soil = context?.desks?.crop?.soilBalance ?? [];
      const soilLost = sumDefined(...soil.map((field) => field.soilLostKgHa));
      const runoffP = sumDefined(...soil.map((field) => field.runoffPKgHa));
      const runoffK = sumDefined(...soil.map((field) => field.runoffKKgHa));
      const leached = sumDefined(...soil.map((field) => field.leachingKgHa));
      rows.push(
        soil.length === 0
          ? notReported(
              'Soil balance',
              'No field published a soil balance in this turn context.',
            )
          : {
              label: 'Soil balance',
              state: 'reported',
              value: [
                soilLost === undefined
                  ? undefined
                  : `${Math.round(soilLost * 10) / 10} kg/ha soil lost`,
                runoffP === undefined ? undefined : `P runoff ${runoffP}`,
                runoffK === undefined ? undefined : `K runoff ${runoffK}`,
                leached === undefined ? undefined : `leached ${leached}`,
              ]
                .filter(isDefined)
                .join(' · '),
              detail: `${soil.length} field(s) with a published balance; cover spend and standing are not published.`,
            },
      );
      const windGates = (
        context?.desks?.sprayerHygiene?.labelCheckRows ?? []
      ).filter(
        (gate) =>
          gate.observedWindMph !== null && gate.windMaxMph !== null,
      );
      const overWind = windGates.filter(
        (gate) => (gate.observedWindMph ?? 0) > (gate.windMaxMph ?? 0),
      );
      rows.push(
        windGates.length === 0
          ? notReported(
              'Spray wind',
              'No field published both an observed and a label maximum wind.',
            )
          : {
              label: 'Spray wind',
              state: 'reported',
              value: `${overWind.length} of ${windGates.length} field(s) over the label cap`,
              detail:
                overWind.length === 0
                  ? 'Every application stayed inside the label wind maximum.'
                  : `${overWind
                      .map(
                        (gate) =>
                          `${gate.fieldId} ${gate.observedWindMph} vs ${gate.windMaxMph} mph`,
                      )
                      .join(' · ')} - drifting conditions, not a wind-smart application.`,
            },
      );
      const labelGates = context?.desks?.sprayerHygiene?.labelCheckRows ?? [];
      const breached = labelGates.filter((gate) => gate.reasons.length > 0);
      rows.push(
        labelGates.length === 0
          ? notReported(
              'Spray compliance',
              'No field published a label gate row in this turn context.',
            )
          : {
              label: 'Spray compliance',
              state: 'reported',
              value: `${breached.length} of ${labelGates.length} field(s) breached a label gate`,
              detail:
                breached.length === 0
                  ? 'Every published field passed its label gate.'
                  : `${breached
                      .slice(0, 3)
                      .map((gate) => `${gate.fieldId}: ${gate.reasons.join(', ')}`)
                      .join(' · ')}${breached.length > 3 ? ` · +${breached.length - 3} more` : ''}`,
            },
      );
      if (irrigationEvents > 0 && irrigationCents !== undefined) {
        settled.push({
          ...moneyRow('Irrigation cost', irrigationCents, 'settled'),
          detail: `Settled across ${irrigationEvents} pass${irrigationEvents === 1 ? '' : 'es'}`,
        });
      }
      const cropNav = terminalNavComponent(score, [
        'growingCrops',
        'inventory',
      ]);
      if (cropNav !== undefined) {
        estimated.push({
          ...moneyRow('Crop NAV', cropNav.cents, 'estimated'),
          detail: `Terminal components ${cropNav.keys.join(', ')}; valuation, not cash`,
        });
      }
      break;
    }
    case 'animals': {
      const herds = context?.herds ?? [];
      const head = herds.reduce(
        (total, herd) => total + (Number.isFinite(herd.head) ? herd.head : 0),
        0,
      );
      const species = [...new Set(herds.map((herd) => herd.speciesId))].sort();
      const productUnits = sumDefined(
        ...herds.map((herd) => herd.productUnits),
      );
      const uncollectedEggs = sumDefined(
        ...herds.map((herd) => herd.detail?.eggLay?.uncollectedEggs),
      );
      const poultryBatches = herds.flatMap(
        (herd) => herd.detail?.poultryBatches ?? [],
      );
      const birds = sumDefined(
        ...poultryBatches.map((batch) => batch.birdCount),
      );
      const awaitingDisposal = (
        context?.desks?.manure?.carcass ?? []
      ).filter((carcass) => !carcass.disposed);
      const overdueDisposal = awaitingDisposal.filter(
        (carcass) => carcass.daysSinceDeath * 24 > carcass.deadlineHours,
      );
      const nearestDeadlineHours =
        awaitingDisposal.length === 0
          ? undefined
          : Math.min(
              ...awaitingDisposal.map(
                (carcass) =>
                  carcass.deadlineHours - carcass.daysSinceDeath * 24,
              ),
            );
      rows.push(
        herds.length === 0
          ? notReported(
              'Herds',
              'No herd records were served in this turn context.',
            )
          : {
              label: 'Herds',
              state: 'reported',
              value: `${herds.length} herd(s) · ${head} head`,
              detail: [
                species.length === 0
                  ? "Sum of each herd's published head count."
                  : `Species: ${species.slice(0, 6).join(', ')} · sum of published head counts`,
                uncollectedEggs === undefined
                  ? undefined
                  : `${uncollectedEggs} egg(s) uncollected`,
                poultryBatches.length === 0
                  ? undefined
                  : `${poultryBatches.length} poultry batch(es)${birds === undefined ? '' : ` · ${birds} bird(s)`}`,
                awaitingDisposal.length === 0
                  ? undefined
                  : `${awaitingDisposal.length} dead stock awaiting disposal${overdueDisposal.length === 0 ? '' : ` · ${overdueDisposal.length} overdue`}${nearestDeadlineHours === undefined ? '' : ` · next deadline ${Math.max(0, Math.round(nearestDeadlineHours))} h`}`,
              ]
                .filter(isDefined)
                .join(' · '),
            },
      );
      if (productUnits !== undefined) {
        rows.push({
          label: 'Product in store',
          state: 'reported',
          value: `${productUnits} unit(s)`,
          detail: "Sum of each herd's published product units",
        });
      }
      const health = herds
        .map((herd) => herd.healthPct)
        .filter((value): value is number => typeof value === 'number');
      const mineralFlags = [
        ...new Set(herds.flatMap((herd) => herd.mineral?.deficiencyFlags ?? [])),
      ].sort();
      const copperBands = [
        ...new Set(
          herds
            .map((herd) => herd.mineral?.copperBand)
            .filter((value): value is string => typeof value === 'string'),
        ),
      ].sort();
      rows.push(
        health.length === 0
          ? notReported(
              'Herd health',
              'No herd published a health score in this turn context.',
            )
          : {
              label: 'Herd health',
              state: 'reported',
              value: `avg ${Math.round((mean(health) ?? 0) * 10) / 10}% · low ${Math.min(...health)}%`,
              detail: [
                `Across ${health.length} herd(s) that published a score`,
                mineralFlags.length === 0
                  ? undefined
                  : `mineral flags: ${mineralFlags.join(', ')}`,
                copperBands.length === 0
                  ? undefined
                  : `copper band: ${copperBands.join(', ')}`,
              ]
                .filter(isDefined)
                .join(' · '),
            },
      );
      const feedReserve = sumDefined(
        ...herds.map((herd) => herd.feedReserveKg),
      );
      const waterReserve = sumDefined(
        ...herds.map((herd) => herd.waterReserveL),
      );
      rows.push(
        feedReserve === undefined && waterReserve === undefined
          ? notReported(
              'Feed and water reserve',
              'No herd published a feed or water reserve.',
            )
          : {
              label: 'Feed and water reserve',
              state: 'reported',
              value: [
                feedReserve === undefined ? undefined : `${feedReserve} kg feed`,
                waterReserve === undefined
                  ? undefined
                  : `${waterReserve} L water`,
              ]
                .filter(isDefined)
                .join(' · '),
              detail: 'Sum of published reserves; not days of cover',
            },
      );
      const livestockNav = terminalNavComponent(score, ['livestock']);
      if (livestockNav !== undefined) {
        estimated.push({
          ...moneyRow('Livestock NAV', livestockNav.cents, 'estimated'),
          detail: 'Terminal holding value; not a sale offer',
        });
      }
      const herdWork = context?.desks?.herdWork;
      if (herdWork !== undefined) {
        const complete = herdWork.sessions.filter(
          (work) => work.complete,
        ).length;
        const procedures = herdWork.procedure ?? [];
        const procedureScores = procedures
          .map((row) => row.procedureScore)
          .filter((value) => Number.isFinite(value));
        const saleMultipliers = procedures
          .map((row) => row.procedureSaleMultiplier)
          .filter((value) => Number.isFinite(value));
        const cleanProcedures = procedures.reduce(
          (sum, row) => sum + (row.cleanProcedures ?? 0),
          0,
        );
        const complicatedProcedures = procedures.reduce(
          (sum, row) => sum + (row.complicatedProcedures ?? 0),
          0,
        );
        const missedTasks = procedures.reduce(
          (sum, row) => sum + (row.missedTasks ?? 0),
          0,
        );
        rows.push({
          label: 'Herd protocols',
          state: 'reported',
          value: [
            `${complete} of ${herdWork.sessions.length} session(s) complete`,
            `vaccine efficacy ${Math.round(herdWork.vaccineEfficacy * 100)}%`,
            procedureScores.length === 0
              ? undefined
              : `procedure score ${Math.round((mean(procedureScores) ?? 0) * 10) / 10}`,
            cleanProcedures + complicatedProcedures === 0
              ? undefined
              : `${cleanProcedures} clean / ${complicatedProcedures} complicated`,
            missedTasks === 0 ? undefined : `${missedTasks} missed task(s)`,
            saleMultipliers.length === 0
              ? undefined
              : `sale ×${Math.round(Math.max(...saleMultipliers) * 100) / 100}`,
          ]
            .filter(isDefined)
            .join(' · '),
          detail: `Fridge ${herdWork.fridgeTempC} C · ${herdWork.fridgeExcursions} excursion(s) · ${herdWork.drenchResistance.length} herd(s) with drench resistance`,
        });
      }
      break;
    }
    case 'apiary': {
      const apiary = context?.desks?.apiary;
      if (Array.isArray(apiary)) {
        const colonies = apiary.map(asRecord);
        const honeyKg = sumDefined(
          ...colonies.map((colony) =>
            typeof colony['honeyKg'] === 'number'
              ? colony['honeyKg']
              : undefined,
          ),
        );
        const onWithdrawal = colonies.filter(
          (colony) => colony['withdrawalActive'] === true,
        ).length;
        rows.push({
          label: 'Colonies',
          state: 'reported',
          value: `${colonies.length}`,
          detail: [
            honeyKg === undefined ? undefined : `${honeyKg} kg honey in store`,
            `${onWithdrawal} on a withdrawal`,
          ]
            .filter(isDefined)
            .join(' · '),
        });
        const storedGrades = colonies
          .map((colony) => colony['storedGrade'])
          .filter((value): value is string => typeof value === 'string');
        const winterRisks = colonies
          .map((colony) => colony['winterRisk'])
          .filter((value): value is string => typeof value === 'string');
        rows.push(
          storedGrades.length === 0 && winterRisks.length === 0
            ? notReported(
                'Winter cover',
                'No colony published a stored grade or winter-risk band.',
              )
            : {
                label: 'Winter cover',
                state: 'reported',
                value: [
                  storedGrades.length === 0
                    ? undefined
                    : `grades ${storedGrades.join(', ')}`,
                  winterRisks.length === 0
                    ? undefined
                    : `winter risk ${winterRisks.join(', ')}`,
                ]
                  .filter(isDefined)
                  .join(' · '),
                detail: 'Stored honey grade and winter-risk band per colony',
              },
        );
        const forage = colonies
          .map((colony) => colony['forageIndex'])
          .filter((value): value is number => typeof value === 'number');
        const bloomOverlap = colonies
          .map((colony) => colony['bloomOverlapDays'])
          .filter((value): value is number => typeof value === 'number');
        rows.push(
          forage.length === 0 && bloomOverlap.length === 0
            ? notReported(
                'Forage and bloom',
                'No colony published a forage index or bloom overlap.',
              )
            : {
                label: 'Forage and bloom',
                state: 'reported',
                value: [
                  forage.length === 0
                    ? undefined
                    : `forage ${Math.round((mean(forage) ?? 0) * 100) / 100}`,
                  bloomOverlap.length === 0
                    ? undefined
                    : `bloom overlap ${Math.max(...bloomOverlap)} day(s)`,
                ]
                  .filter(isDefined)
                  .join(' · '),
                detail: 'Site learning from the published forage and bloom readings',
              },
        );
        const siting = colonies
          .map((colony) => colony['sitingHazardFactor'])
          .filter((value): value is number => typeof value === 'number');
        const drift = colonies
          .map((colony) => colony['driftExposureFactor'])
          .filter((value): value is number => typeof value === 'number');
        rows.push(
          siting.length === 0 && drift.length === 0
            ? notReported(
                'Siting exposure',
                'No colony published a siting or drift factor.',
              )
            : {
                label: 'Siting exposure',
                state: 'reported',
                value: [
                  siting.length === 0
                    ? undefined
                    : `siting ×${Math.max(...siting)}`,
                  drift.length === 0
                    ? undefined
                    : `drift ×${Math.max(...drift)}`,
                ]
                  .filter(isDefined)
                  .join(' · '),
                detail: 'Higher factors mean more exposure at this placement',
              },
        );
        const survivors = sumDefined(
          ...colonies.map((colony) =>
            typeof colony['springSurvivors'] === 'number'
              ? colony['springSurvivors']
              : undefined,
          ),
        );
        const winterDeficit = sumDefined(
          ...colonies.map((colony) =>
            typeof colony['winterFeedDeficitKg'] === 'number'
              ? colony['winterFeedDeficitKg']
              : undefined,
          ),
        );
        const placements = [
          ...new Set(
            colonies
              .map((colony) => colony['placement'])
              .filter((value): value is string => typeof value === 'string'),
          ),
        ].sort();
        rows.push(
          survivors === undefined &&
            winterDeficit === undefined &&
            placements.length === 0
            ? notReported(
                'Colony outcome',
                'No colony published a survivor count, winter feed deficit or placement.',
              )
            : {
                label: 'Colony outcome',
                state: 'reported',
                value: [
                  survivors === undefined
                    ? undefined
                    : `${survivors} spring survivor(s)`,
                  winterDeficit === undefined
                    ? undefined
                    : `${winterDeficit} kg winter feed deficit`,
                  placements.length === 0
                    ? undefined
                    : `placed: ${placements.join(', ')}`,
                ]
                  .filter(isDefined)
                  .join(' · '),
                detail: 'Days occupied are not published; colony outcome is.',
              },
        );
        const apiaryNav = terminalNavComponent(score, ['apiary']);
        if (apiaryNav !== undefined) {
          estimated.push({
            ...moneyRow('Apiary NAV', apiaryNav.cents, 'estimated'),
            detail: 'Terminal holding value; not honey revenue',
          });
        }
      } else {
        rows.push(
          notReported(
            'Colonies',
            'No apiary records were served in this turn context.',
          ),
        );
      }
      break;
    }
    case 'equipment': {
      const machines = context?.machines ?? [];
      const resale = sumDefined(
        ...machines.map((machine) => machine.resaleValueCents),
      );
      rows.push(
        machines.length === 0
          ? notReported(
              'Fleet',
              'No machine records were served in this turn context.',
            )
          : {
              label: 'Fleet',
              state: 'reported',
              value: `${machines.length} machine(s)`,
              detail: `${machines.filter((machine) => machine.outOfService === true).length} out of service · ${machines.filter((machine) => machine.serviceDue === true).length} service due · ${machines.filter((machine) => machine.leased === true).length} leased`,
            },
      );
      if (resale !== undefined) {
        estimated.push({
          ...moneyRow('Fleet resale', resale, 'estimated'),
          detail: 'Catalog condition value today; not a sale offer',
        });
      }
      const fuel = context?.desks?.equipment?.fuel;
      const machineFuel = sumDefined(...machines.map((machine) => machine.fuelTankL));
      const lowReserve = fuel?.machines.filter((row) => row.lowReserve).length;
      rows.push(
        fuel === undefined && machineFuel === undefined
          ? notReported(
              'Fuel',
              'No fuel reading was published for the fleet or the yard.',
            )
          : {
              label: 'Fuel',
              state: 'reported',
              value: [
                fuel === undefined
                  ? undefined
                  : `${fuel.yardDieselL} L yard diesel`,
                machineFuel === undefined
                  ? undefined
                  : `${Math.round(machineFuel * 10) / 10} L in machine tanks`,
                lowReserve === undefined
                  ? undefined
                  : `${lowReserve} machine(s) at reserve`,
              ]
                .filter(isDefined)
                .join(' · '),
              detail: [
                fuel?.quoteCentsPerL === undefined
                  ? undefined
                  : `${money(fuel.quoteCentsPerL)}/L quoted`,
                fuel?.enablingTool === undefined
                  ? undefined
                  : `Refuelling goes through ${toolCapabilityLabel(fuel.enablingTool)}`,
                'Burn rate and hours to empty are not published.',
              ]
                .filter(isDefined)
                .join(' · '),
            },
      );
      break;
    }
    case 'finance': {
      const finance = context?.finance;
      for (const [rowLabel, cents] of [
        ['Cash', finance?.cashCents],
        ['Debt', finance?.debtCents],
        ['Operating line', finance?.operatingLineCents],
        ['NAV', finance?.navCents],
      ] as const) {
        settled.push(moneyRow(rowLabel, cents, 'settled'));
      }
      const tax = context?.desks?.tax;
      if (tax !== undefined) {
        estimated.push({
          ...moneyRow('Tax balance due', tax.balanceDueCents, 'estimated'),
          detail: 'Engine year-to-date figure; not a filed return',
        });
        rows.push({
          label: 'Tax',
          state: 'reported',
          value: tax.filedThisYear ? 'Filed this year' : 'Not filed this year',
          ...(tax.extensionThisYear ? { detail: 'Extension on file' } : {}),
        });
      }
      const lender = context?.desks?.lender;
      if (lender !== undefined) {
        estimated.push({
          ...moneyRow('Borrowing base', lender.advanceCents, 'estimated'),
          detail: 'Lender advance on pledged collateral; not cash in hand',
        });
        rows.push({
          label: 'Lender',
          state: 'reported',
          value: lender.enforcementActive
            ? 'Enforcement active'
            : 'No enforcement',
          detail: `Next covenant check day ${lender.nextCovenantCheckDay} · ${lender.pledgedCollateralIds.length} pledged lot(s)`,
        });
      }
      const budget = context?.roundBudget;
      if (budget !== undefined) {
        rows.push({
          label: 'Turnover budget',
          state: 'reported',
          value: `${budget.used} of ${budget.max} rounds used`,
          detail: `${budget.left} left this phase; a round spent is a decision not taken`,
        });
      }
      const terminal = score?.terminal;
      if (terminal !== undefined) {
        const buckets = Object.keys(terminal).sort();
        rows.push({
          label: 'NAV buckets',
          state: 'reported',
          value: `${buckets.length} component(s)`,
          detail: `${buckets.slice(0, 6).join(', ')}${buckets.length > 6 ? ', …' : ''}`,
        });
      }
      const carryover = context?.desks?.carryover;
      if (carryover !== undefined && carryover.orders.length > 0) {
        const overdue = carryover.orders.filter(
          (order) => order.overdueDays > 0,
        ).length;
        const paused = carryover.orders.filter(
          (order) => order.pausedDays > 0,
        ).length;
        const open = carryover.orders.filter(
          (order) => order.windowOpen,
        ).length;
        rows.push({
          label: 'Carryover',
          state: 'reported',
          value: `${carryover.orders.length} order(s) · ${open} window-open`,
          detail: `${overdue} overdue · ${paused} paused${
            carryover.lifecycleAges === undefined ||
            carryover.lifecycleAges.length === 0
              ? ''
              : ` · ${carryover.lifecycleAges.length} lifecycle age(s)`
          }`,
        });
      }
      rows.push(
        notReported(
          'Insurance and mitigation lessons',
          'Insurance cover, mitigation spend against damage avoided and conduct reconciliation are not published in this turn context.',
        ),
      );
      rows.push(
        notReported(
          'Shared cost and feed timing',
          'Shared enterprise costs, feed-timing value and spend-versus-gain are not broken out in this turn context.',
        ),
      );
      break;
    }
    case 'land': {
      const pasture = context?.desks?.pasture;
      if (pasture !== undefined) {
        const grazingRentCents = pasture.leases.reduce(
          (total, lease) => total + lease.annualRentCents,
          0,
        );
        if (pasture.leases.length > 0) {
          estimated.push({
            ...moneyRow(
              'Grazing rent (annual)',
              grazingRentCents,
              'estimated',
            ),
            detail:
              'Contracted annual rent across grazing leases; not posted rent',
          });
        }
        rows.push({
          label: 'Pasture',
          state: 'reported',
          value: `${pasture.pastureAcres} acre(s) · ${pasture.leases.length} lease(s)`,
          detail: `${pasture.paddocks.length} paddock(s) · ${pasture.stocking.length} herd(s) stocked`,
        });
      }
      const landEnterprise = context?.desks?.landEnterprise;
      if (landEnterprise !== undefined) {
        const enrolledAcres = landEnterprise.enrollments.reduce(
          (total, enrollment) => total + enrollment.acres,
          0,
        );
        const annualPayments = landEnterprise.enrollments.reduce(
          (total, enrollment) => total + enrollment.annualPaymentCents,
          0,
        );
        if (landEnterprise.enrollments.length > 0) {
          estimated.push({
            ...moneyRow(
              'Land-enterprise payments (annual)',
              annualPayments,
              'estimated',
            ),
            detail:
              'Contracted annual payment across enrollments; not received cash',
          });
        }
        rows.push({
          label: 'Land enterprise',
          state: 'reported',
          value: `${landEnterprise.enrollments.length} enrollment(s) · ${enrolledAcres} acre(s)`,
          detail: [
            enrolledAcres > 0
              ? `rate ${money(Math.round(annualPayments / enrolledAcres))}/acre/year`
              : undefined,
            'estimate: contracted annual payment, not received cash',
            landEnterprise.alerts.length === 0
              ? undefined
              : `${landEnterprise.alerts.length} alert(s)`,
          ]
            .filter(isDefined)
            .join(' · '),
        });
      }
      break;
    }
    case 'people': {
      const workers = context?.workers ?? [];
      const labour = context?.desks?.labour;
      rows.push({
        label: 'Workers',
        state: 'reported',
        value: `${workers.length} worker record(s)`,
      });
      if (labour !== undefined) {
        rows.push({
          label: 'On call',
          state: 'reported',
          value: `${labour.onCallHead} hand(s)`,
          detail: `Fresh as of day ${labour.freshAsOfDay}${labour.reserveConfigured ? ' · reserve configured' : ''}`,
        });
        rows.push({
          label: 'Conduct',
          state: 'reported',
          value: `${labour.penaltyNoticeCount} penalty notice(s) · ${money(labour.assessedPenaltyCents)} assessed`,
          detail: [
            `${labour.unfiledMarkers.length} unfiled marker(s)`,
            labour.reserveBondCents > 0
              ? `${money(labour.reserveBondCents)} reserve bond`
              : 'no reserve bond held',
            labour.lastPenaltyNight === undefined
              ? 'no penalty posted yet'
              : `last penalty night ${labour.lastPenaltyNight.day}`,
          ].join(' · '),
        });
        settled.push(
          moneyRow('Labour penalties', labour.assessedPenaltyCents, 'settled'),
        );
        if (labour.reserveBondCents > 0) {
          settled.push(
            moneyRow('Labour reserve bond', labour.reserveBondCents, 'settled'),
          );
        }
      }
      break;
    }
  }
  if (coverage !== undefined) rows.push(coverage.row);
  return {
    id,
    label,
    ...(coverage === undefined ? {} : { active: coverage.active }),
    money: enterpriseMoney(label, settled, estimated),
    decisions: enterpriseDecisionRow(id, journal),
    rows: rows.slice(0, MAX_ENTERPRISE_ROWS),
  };
}

function enterpriseRecaps(
  context: TurnContext | undefined,
  journal: SeasonRecapInput['journal'],
  score: FarmScoreView | undefined,
): readonly EnterpriseRecap[] {
  return ENTERPRISE_ORDER.map((entry) =>
    enterpriseRecap(entry.id, context, journal, score),
  );
}

/**
 * One place that checks the recap's own numbers: every money row must be
 * finite, and the terminal NAV components must reconcile to their total.
 * These are checks of the published figures, never a re-estimate.
 */
function reconciliationRows(
  recap: SeasonRecap,
  session: SessionView,
  context: TurnContext | undefined,
  score: FarmScoreView | undefined,
): readonly RecapRow[] {
  const moneyValues: { readonly label: string; readonly cents: number }[] = [];
  const collect = (scope: string, rows: readonly RecapRow[]): void => {
    for (const row of rows) {
      if (row.cents !== undefined) {
        moneyValues.push({ label: `${scope} · ${row.label}`, cents: row.cents });
      }
    }
  };
  collect('Money settled', recap.money.settled);
  collect('Money estimated', recap.money.estimated);
  for (const enterprise of recap.enterprises) {
    collect(`${enterprise.label} settled`, enterprise.money.settled);
    collect(`${enterprise.label} estimated`, enterprise.money.estimated);
  }
  const notFinite = moneyValues.filter((row) => !Number.isFinite(row.cents));
  const rows: RecapRow[] = [
    notFinite.length === 0
      ? {
          label: 'Value check',
          state: 'reported',
          value: `All ${moneyValues.length} money value(s) finite`,
        }
      : {
          label: 'Value check',
          state: 'reported',
          value: `${notFinite.length} of ${moneyValues.length} money value(s) not finite`,
          detail: notFinite
            .slice(0, 3)
            .map((row) => row.label)
            .join(' · '),
        },
  ];
  const terminal = score?.terminal;
  if (terminal !== undefined) {
    const total = terminal['total'];
    const parts = Object.entries(terminal).filter(([key]) => key !== 'total');
    const componentSum = sumDefined(...parts.map(([, value]) => value));
    if (total !== undefined && componentSum !== undefined) {
      const delta = componentSum - total;
      rows.push({
        label: 'NAV split',
        state: 'reported',
        value:
          delta === 0
            ? 'Components reconcile to the total'
            : `Components differ from the total by ${money(delta)}`,
        detail: `${parts.length} component(s) · cash ${money(context?.finance?.cashCents ?? session.cashCents)}`,
      });
    }
  }
  return rows;
}

export function buildSeasonRecap(input: SeasonRecapInput): SeasonRecap {
  const { session, context, score, journal } = input;
  const recap: SeasonRecap = {
    summary: summaryRows(session, context),
    money: moneyRows(session, context, score),
    score: scoreRows(score),
    decisions: decisionRows(journal),
    weather: weatherRows(context, journal),
    inputs: inputRows(context),
    spatial: spatialRows(context),
    checks: [],
    enterprises: enterpriseRecaps(context, journal, score),
    next: [...NEXT_STEPS],
  };
  return {
    ...recap,
    checks: reconciliationRows(recap, session, context, score),
  };
}
