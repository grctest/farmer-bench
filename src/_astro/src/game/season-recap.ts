import type { FarmScoreView, SessionView, TurnContext } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format.ts';
import { explainCode, type JournalCategory } from './language.ts';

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
  return {
    settled: [
      moneyRow('Cash', finance?.cashCents ?? session.cashCents, 'settled'),
      moneyRow('Debt', finance?.debtCents ?? session.debtCents, 'settled'),
      moneyRow('Operating line', finance?.operatingLineCents, 'settled'),
      moneyRow('NAV', finance?.navCents ?? session.navCents, 'settled'),
    ],
    estimated: [
      moneyRow('Herd value', herdCents, 'estimated'),
      moneyRow('Growing crops', terminal?.['growingCrops'], 'estimated'),
      moneyRow('Inventory', terminal?.['inventory'], 'estimated'),
    ],
  };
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

export function buildSeasonRecap(input: SeasonRecapInput): SeasonRecap {
  const { session, context, score, journal } = input;
  return {
    summary: summaryRows(session, context),
    money: moneyRows(session, context, score),
    score: scoreRows(score),
    decisions: decisionRows(journal),
    next: [...NEXT_STEPS],
  };
}
