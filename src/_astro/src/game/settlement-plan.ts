import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Game logic#Settlement priority plan]]
type Scalar = string | number | boolean;
type Fields = Readonly<Record<string, Scalar>>;

/** One tier of the liquidation priority order. */
export interface PriorityRow {
  readonly rank: number;
  readonly label: string;
  readonly amountCents?: number;
  readonly status: 'reported' | 'cleared' | 'not reported';
}

/** One recoverable source of value in a forced liquidation. */
export interface RecoveryRow {
  readonly source: string;
  readonly valueCents?: number;
  readonly status: 'valued' | 'empty';
  readonly note: string;
}

/** One step of the engine's discharge sequence. */
export interface DischargeStep {
  readonly step: number;
  readonly label: string;
  readonly done: boolean;
  readonly detail: string;
}

/** Obligations against resources, with a short plain-language result. */
export interface SettlementRecap {
  readonly obligationsCents?: number;
  readonly resourcesCents?: number;
  readonly shortfallCents?: number;
  readonly surplusCents?: number;
  readonly summary: string;
}

interface PriorityConcept {
  readonly rank: number;
  readonly label: string;
  readonly kind: RegExp;
  readonly field: RegExp;
  readonly amount: readonly RegExp[];
  readonly exclude?: RegExp;
}

interface RecoverySource {
  readonly source: string;
  readonly note: string;
  readonly kind: RegExp;
  readonly field: RegExp;
  readonly value: readonly RegExp[];
  readonly exclude?: RegExp;
}

interface DischargeDefinition {
  readonly label: string;
  readonly keys: RegExp;
  readonly money: boolean;
}

const EQUITY_RANK = 6;

/**
 * Liquidation priority mirrors the engine's insolvency order: secured claims,
 * taxes, wages, the operating line, unsecured creditors, then equity. Each row
 * exists only when a record actually reports that concept.
 */
const PRIORITY_CONCEPTS: readonly PriorityConcept[] = [
  {
    rank: 1,
    label: 'Secured debt',
    kind: /secured|mortgage|lien|collateral|pledge|security|loan|note|debt/i,
    field: /secured|mortgage|lien|collateral|pledge/i,
    amount: [
      /balanceCents|principalCents|owedCents|outstandingCents|remainingCents|lienCents|mortgage.*cents/i,
      /amountCents|valueCents/i,
    ],
    exclude: /rate|bps|pct|percent|day|year|term|interest/i,
  },
  {
    rank: 2,
    label: 'Taxes',
    kind: /tax|treasury|irs|revenue/i,
    field: /tax/i,
    amount: [
      /(accrued|owed|due|payable|liability|balance|amount).*cents/i,
      /tax.*cents/i,
    ],
    exclude: /prepaid|paid|refund|credit|pct|rate|year|day/i,
  },
  {
    rank: 3,
    label: 'Wages',
    kind: /wage|payroll|labor|labour|worker|employee|crew/i,
    field: /wage|payroll|salary|compensation/i,
    amount: [
      /(wages?|payroll|salary).*cents/i,
      /(owed|due|payable|accrued|balance|amount).*cents/i,
    ],
    exclude: /pct|percent|days?|deposit|penalty|assessed|comp|rate/i,
  },
  {
    rank: 4,
    label: 'Operating line',
    kind: /operating|credit.?line|line.?of.?credit|revolver/i,
    field: /operating.?line|credit.?line|revolv/i,
    amount: [
      /drawnCents|debtCents|outstandingCents|balanceCents/i,
      /amountCents/i,
    ],
    exclude: /limit|available|headroom|pct|rate|interest|day|year/i,
  },
  {
    rank: 5,
    label: 'Unsecured creditors',
    kind: /creditor|payable|obligation|supplier|vendor|unsecured|account/i,
    field: /payable|owed|creditor|obligation/i,
    amount: [/amountCents|balanceCents|owedCents|dueCents|payableCents/i],
    exclude: /tax|wage|payroll|secured|interest|pct|day|year|rate/i,
  },
  {
    rank: EQUITY_RANK,
    label: 'Equity',
    kind: /equity|capital|coop|owner/i,
    field: /equity|capital/i,
    amount: [
      /equityCents|capitalCents/i,
      /valueCents|balanceCents|amountCents/i,
    ],
    exclude: /call|pct|rate|day|year/i,
  },
];

/**
 * Recovery sources are the asset classes the terminal liquidation actually
 * converts: collateral, receivables, inventory and cash. Only records that
 * carry a value produce a row.
 */
const RECOVERY_SOURCES: readonly RecoverySource[] = [
  {
    source: 'Collateral',
    note: 'Pledged and owned asset value',
    kind: /collateral|land|machine|equipment|herd|livestock|apiary|structure|asset|pledge|mortgage|lien|security|parcel/i,
    field: /collateral|marketValue|resaleValue|appraised/i,
    value: [
      /marketValueCents|appraisedCents|resaleValueCents|collateralValueCents|fullConditionValueCents/i,
      /valueCents/i,
    ],
    exclude: /lien|owed|debt|balance|mortgage|feedReserve|purchase|cost/i,
  },
  {
    source: 'Receivables',
    note: 'Amounts owed to the farm',
    kind: /receivable|contract|invoice/i,
    field: /receivable/i,
    value: [/receivableCents|amountDueCents|owedToFarmCents/i],
    exclude: /payable|fee|discount|tax|wage|pct|day|year/i,
  },
  {
    source: 'Inventory',
    note: 'Unsold stock at book value',
    kind: /inventory|lot|stock|grain|storage/i,
    field: /inventory/i,
    value: [/valueCents|marketValueCents|bookValueCents/i],
    exclude: /feedReserve|pct|quantity/i,
  },
  {
    source: 'Cash',
    note: 'Cash on hand and in the bank',
    kind: /cash|finance|ledger|bank|account/i,
    field: /cash/i,
    value: [/cashCents|bankBalanceCents|availableCashCents/i, /balanceCents/i],
    exclude: /debt|owed|tax|payable|pct|day/i,
  },
];

/** The discharge steps the engine reports, in posting order. */
const DISCHARGE_STEPS: readonly DischargeDefinition[] = [
  {
    label: 'Liquidation order',
    keys: /liquidation.?order|priority.?order|asset.?order/i,
    money: false,
  },
  {
    label: 'Recovery',
    keys: /recoveredCents|recoveryCents|recoveriesCents/i,
    money: true,
  },
  {
    label: 'Discharge',
    keys: /dischargedCents|dischargeCents/i,
    money: true,
  },
  {
    label: 'Remaining debt',
    keys: /remainingDebtCents|remainingCents|debtRemainingCents/i,
    money: true,
  },
  {
    label: 'Payout',
    keys: /payoutCents|terminalPayoutCents|settlementPayoutCents/i,
    money: true,
  },
];

const TICKET_PROCEEDS =
  /netCents|netProceedsCents|proceedsCents|payableCents|postedCents|payoutCents/i;
const TICKET_PROCEEDS_EXCLUDE = /fee|discount|tax|due|owed/i;
const TICKET_DUE = /amountDueCents|owedCents|dueCents|balanceCents/i;
const TICKET_DUE_EXCLUDE = /net|paid|posted|receivable/i;

function fieldsOf(record: EntityRecordView): Fields {
  return record.fields ?? {};
}

function numeric(value: Scalar): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function sumDefined(
  values: readonly (number | undefined)[],
): number | undefined {
  let total: number | undefined;
  for (const value of values) {
    if (value === undefined || !Number.isFinite(value)) continue;
    total = (total ?? 0) + value;
  }
  return total;
}

function numberFor(
  fields: Fields,
  patterns: readonly RegExp[],
  exclude?: RegExp,
): number | undefined {
  for (const pattern of patterns) {
    for (const [key, value] of Object.entries(fields)) {
      if (!pattern.test(key) || (exclude?.test(key) ?? false)) continue;
      const amount = numeric(value);
      if (amount !== undefined) return amount;
    }
  }
  return undefined;
}

function matches(
  record: EntityRecordView,
  kind: RegExp,
  field: RegExp,
): boolean {
  if (kind.test(record.kind)) return true;
  return Object.keys(fieldsOf(record)).some((key) => field.test(key));
}

/**
 * The liquidation priority stack, highest priority first. A tier is listed
 * only when the records report it; its amount is the sum of the amounts those
 * records actually carry, never a derived or assumed figure.
 */
export function priorityStack(
  records: readonly EntityRecordView[],
): PriorityRow[] {
  const rows: PriorityRow[] = [];
  for (const concept of PRIORITY_CONCEPTS) {
    const matched = records.filter((record) =>
      matches(record, concept.kind, concept.field),
    );
    if (matched.length === 0) continue;
    const amountCents = sumDefined(
      matched.map((record) =>
        numberFor(fieldsOf(record), concept.amount, concept.exclude),
      ),
    );
    rows.push({
      rank: concept.rank,
      label: concept.label,
      ...(amountCents === undefined ? {} : { amountCents }),
      status:
        amountCents === undefined
          ? 'not reported'
          : amountCents === 0
            ? 'cleared'
            : 'reported',
    });
  }
  return rows;
}

/**
 * Recoverable value by asset source. Sources without a reported value are
 * omitted rather than shown as zero.
 */
export function recoveryRows(
  records: readonly EntityRecordView[],
): RecoveryRow[] {
  const rows: RecoveryRow[] = [];
  for (const source of RECOVERY_SOURCES) {
    const matched = records.filter((record) =>
      matches(record, source.kind, source.field),
    );
    const values = matched.map((record) =>
      numberFor(fieldsOf(record), source.value, source.exclude),
    );
    const valueCents = sumDefined(values);
    if (valueCents === undefined) continue;
    const counted = values.filter((value) => value !== undefined).length;
    rows.push({
      source: source.source,
      valueCents,
      status: valueCents === 0 ? 'empty' : 'valued',
      note: `${source.note} (${counted} record${counted === 1 ? '' : 's'})`,
    });
  }
  return rows;
}

/**
 * The discharge sequence as the engine reports it. Steps with no reported
 * field stay pending, and no plan at all is returned when nothing is reported.
 */
export function dischargePlan(
  records: readonly EntityRecordView[],
): DischargeStep[] {
  const steps = DISCHARGE_STEPS.map((definition, index) => {
    for (const record of records) {
      for (const [key, value] of Object.entries(fieldsOf(record))) {
        if (!definition.keys.test(key)) continue;
        if (definition.money) {
          const cents = numeric(value);
          if (cents === undefined) continue;
          return {
            step: index + 1,
            label: definition.label,
            done: true,
            detail: money(cents),
          };
        }
        if (typeof value === 'string' && value.length > 0) {
          return {
            step: index + 1,
            label: definition.label,
            done: true,
            detail: value,
          };
        }
      }
    }
    return {
      step: index + 1,
      label: definition.label,
      done: false,
      detail: 'Not reported.',
    };
  });
  return steps.some((step) => step.done) ? steps : [];
}

function ticketAmounts(ticket: EntityRecordView): {
  readonly proceeds?: number;
  readonly due?: number;
} {
  const fields = fieldsOf(ticket);
  return {
    proceeds: numberFor(fields, [TICKET_PROCEEDS], TICKET_PROCEEDS_EXCLUDE),
    due: numberFor(fields, [TICKET_DUE], TICKET_DUE_EXCLUDE),
  };
}

function recapSummary(
  obligationsCents: number | undefined,
  resourcesCents: number | undefined,
  shortfallCents: number | undefined,
  surplusCents: number | undefined,
): string {
  if (obligationsCents !== undefined && resourcesCents !== undefined) {
    if (shortfallCents !== undefined) {
      return (
        `Shortfall of ${money(shortfallCents)} after ` +
        `${money(resourcesCents)} of resources against ` +
        `${money(obligationsCents)} of obligations.`
      );
    }
    return (
      `Surplus of ${money(surplusCents)} after ` +
      `${money(resourcesCents)} of resources cover ` +
      `${money(obligationsCents)} of obligations.`
    );
  }
  if (obligationsCents !== undefined) {
    return `Obligations of ${money(obligationsCents)} are reported; resources are not.`;
  }
  if (resourcesCents !== undefined) {
    return `Resources of ${money(resourcesCents)} are reported; obligations are not.`;
  }
  return 'No settlement figures are reported.';
}

/**
 * Obligations against resources for the selected ticket. The difference is
 * only computed when both sides are known; a missing side is left out rather
 * than treated as zero.
 */
export function settlementRecap(
  records: readonly EntityRecordView[],
  ticket?: EntityRecordView,
): SettlementRecap | undefined {
  const obligations: (number | undefined)[] = priorityStack(records)
    .filter((row) => row.rank < EQUITY_RANK)
    .map((row) => row.amountCents);
  const resources: (number | undefined)[] = recoveryRows(records).map(
    (row) => row.valueCents,
  );
  if (ticket !== undefined) {
    const amounts = ticketAmounts(ticket);
    obligations.push(amounts.due);
    resources.push(amounts.proceeds);
  }
  const obligationsCents = sumDefined(obligations);
  const resourcesCents = sumDefined(resources);
  if (obligationsCents === undefined && resourcesCents === undefined) {
    return undefined;
  }
  const difference =
    obligationsCents === undefined || resourcesCents === undefined
      ? undefined
      : obligationsCents - resourcesCents;
  const shortfallCents =
    difference !== undefined && difference > 0 ? difference : undefined;
  const surplusCents =
    difference !== undefined && difference <= 0
      ? Math.abs(difference)
      : undefined;
  return {
    ...(obligationsCents === undefined ? {} : { obligationsCents }),
    ...(resourcesCents === undefined ? {} : { resourcesCents }),
    ...(shortfallCents === undefined ? {} : { shortfallCents }),
    ...(surplusCents === undefined ? {} : { surplusCents }),
    summary: recapSummary(
      obligationsCents,
      resourcesCents,
      shortfallCents,
      surplusCents,
    ),
  };
}
