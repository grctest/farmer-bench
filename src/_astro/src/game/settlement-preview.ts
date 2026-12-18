import { match } from 'ts-pattern';
import type {
  ReceiptRow,
  ToolReceiptLine,
} from '@/components/common/game-ui';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Game logic#Settlement preview]]
export type SettlementRowKind =
  | 'base'
  | 'adjustment'
  | 'fee'
  | 'premium'
  | 'memo'
  | 'net';

export interface SettlementRow {
  readonly label: string;
  readonly value: string;
  readonly estimate: boolean;
  readonly kind: SettlementRowKind;
}

type Scalar = string | number | boolean;
type NestedDetails = Readonly<Record<string, Scalar>>;

export type SettlementDetails = Readonly<
  Record<string, Scalar | NestedDetails>
>;

/**
 * Every settlement-shaped detail as a receipt line, even when the engine
 * published no net. A zero stays a value; only absent keys are dropped. The
 * basis is the caller's: a preview is an estimate, a committed receipt is
 * settled, and a key the engine marks as an estimate keeps that label.
 */
export function receiptLinesFromDetails(
  details: SettlementDetails | undefined,
  basis: 'settled' | 'estimate' = 'settled',
): readonly ToolReceiptLine[] {
  if (details === undefined) return [];
  return flattenDetails(details)
    .filter(([key]) => SETTLEMENT_KEY.test(key))
    .map(([key, value]) => ({
      label: LABELS[key] ?? ticketLabel(key),
      value: format(key, value),
      kind: rowKind(key),
      basis: ESTIMATE_KEY.test(key) ? 'estimate' : basis,
    }));
}

export interface SettlementPreview {
  /**
   * Rich ticket rows, net last, in the legacy receipt shape.
   * `ReceiptRow` so the existing `SettlementTicket` consumer still compiles.
   */
  readonly rows: readonly ReceiptRow[];
  /** The same rows, without the legacy receipt compatibility intersection. */
  readonly lines: readonly SettlementRow[];
  readonly netCents: number;
}

const SETTLEMENT_KEY =
  /cents|price|quantity|qty|bushel|pct|percent|shrink|discount|basis|fee|premium|net|proceed|payable|commission|checkoff|storage|handling|freight|drying|moisture|dock|levy|charge|tax|gross|amount|total|deduct|penalt|adjust|payback/i;
const ESTIMATE_KEY = /estimat|project|forecast|indicative/i;
const NET_KEY = /net|proceed|payable/i;
const PREMIUM_KEY = /premium|bonus|incentive/i;
const FEE_KEY =
  /fee|handling|freight|commission|checkoff|storage|cost|levy|charge|tax|drying|toll|payoff|capital|reserve|closing/i;
const ADJUSTMENT_KEY =
  /basis|discount|dock|shrink|moisture|grade|damage|foreign|test.?weight|adjust|penalt|deduct/i;
/**
 * Non-cash lines: a cost basis, a paper gain, a liability or a NAV move is
 * shown on the ticket but never counted as money in or out.
 */
const MEMO_KEY =
  /costbasis|bookbasis|capitalgain|navdelta|bookvalue|liabilit|equity|apprais/i;

const KIND_ORDER: Readonly<Record<SettlementRowKind, number>> = {
  base: 0,
  adjustment: 1,
  premium: 2,
  memo: 3,
  fee: 4,
  net: 5,
};

const LABELS: Readonly<Record<string, string>> = {
  basePriceCents: 'Base price',
  basisCents: 'Basis',
  gradeDiscountCents: 'Grade discount',
  moistureDiscountCents: 'Moisture discount',
  dryingCostCents: 'Drying',
  handlingCents: 'Handling',
  freightCents: 'Freight',
  commissionCents: 'Commission',
  checkoffCents: 'Checkoff',
  storageCents: 'Storage',
  premiumCents: 'Premium',
  feeCents: 'Fees',
  netCents: 'Net',
  netQuantity: 'Net quantity',
  shrinkPct: 'Shrink',
  salePriceCents: 'Sale price',
  costBasisCents: 'Cost basis (memo)',
  bookBasisCents: 'Book basis (memo)',
  capitalGainCents: 'Capital gain (memo)',
  mortgagePayoffCents: 'Mortgage payoff',
  closingCostsCents: 'Closing costs',
  netCashCents: 'Net sale',
  cashProceedsCents: 'Cash proceeds',
  capitalCents: 'Capital cost',
  decommissionLiabilityCents: 'Decommission liability (memo)',
  decommissionReserveCents: 'Decommission reserve',
  annualRevenueCents: 'Annual revenue',
  navDeltaCents: 'NAV change (memo)',
  paybackYears: 'Payback',
};

function format(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  if (/years/i.test(key)) return `${rounded} years`;
  return /pct|percent/i.test(key) ? `${rounded}%` : String(rounded);
}

function isScalar(value: unknown): value is Scalar {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

/**
 * Merges scalar entries from the flat record with a nested `settlement` or
 * `ticket` record. Dotted keys such as `settlement.netCents` are treated as
 * the nested form they describe. The first value for a leaf key wins, so a
 * flat key keeps precedence over the same key nested below it.
 */
function flattenDetails(details: SettlementDetails): [string, Scalar][] {
  const merged = new Map<string, Scalar>();
  const add = (key: string, value: Scalar): void => {
    const leaf =
      key
        .split('.')
        .filter((part) => part !== '')
        .at(-1) ?? key;
    if (leaf !== '' && !merged.has(leaf)) merged.set(leaf, value);
  };
  for (const [key, value] of Object.entries(details)) {
    if (isScalar(value)) add(key, value);
  }
  for (const [key, value] of Object.entries(details)) {
    if (isScalar(value) || !/settle|ticket/i.test(key)) continue;
    if (value === null || typeof value !== 'object') continue;
    for (const [nestedKey, nestedValue] of Object.entries(value)) {
      if (isScalar(nestedValue)) add(nestedKey, nestedValue);
    }
  }
  return [...merged.entries()];
}

function rowKind(key: string): SettlementRowKind {
  if (NET_KEY.test(key)) return 'net';
  if (MEMO_KEY.test(key)) return 'memo';
  if (PREMIUM_KEY.test(key)) return 'premium';
  if (FEE_KEY.test(key)) return 'fee';
  if (ADJUSTMENT_KEY.test(key)) return 'adjustment';
  return 'base';
}

function netRank(key: string): number {
  return /net.*cents|proceeds|payable/i.test(key) ? 1 : 0;
}

function netCentsOf(
  entries: readonly (readonly [string, Scalar])[],
): number | undefined {
  const cents = entries.filter(
    (entry): entry is [string, number] =>
      typeof entry[1] === 'number' &&
      Number.isFinite(entry[1]) &&
      /cents/i.test(entry[0]) &&
      NET_KEY.test(entry[0]),
  );
  const exact =
    cents.find(([key]) => /^netCents$/i.test(key)) ??
    cents.find(([key]) => /^cashProceedsCents$/i.test(key)) ??
    cents.find(([key]) => /^netCashCents$/i.test(key));
  return exact?.[1] ?? cents[0]?.[1];
}

/**
 * Turns a preview result's settlement details into an itemized ticket. Reads
 * the flat record plus a nested settlement/ticket record and keeps every
 * settlement-shaped key, grouped base, adjustments, premiums, fees, then net.
 */
export function settlementPreview(
  details: SettlementDetails | undefined,
): SettlementPreview | undefined {
  if (details === undefined) return undefined;
  const entries = flattenDetails(details).filter(([key]) =>
    SETTLEMENT_KEY.test(key),
  );
  const netCents = netCentsOf(entries);
  if (netCents === undefined) return undefined;
  const ordered = entries
    .map(([key, value], index) => ({
      key,
      value,
      index,
      kind: rowKind(key),
    }))
    .sort((left, right) => {
      const byKind = KIND_ORDER[left.kind] - KIND_ORDER[right.kind];
      if (byKind !== 0) return byKind;
      if (left.kind === 'net') {
        return (
          netRank(left.key) - netRank(right.key) || left.index - right.index
        );
      }
      return left.index - right.index;
    });
  const lines: SettlementRow[] = ordered.map(({ key, value, kind }) => ({
    label: LABELS[key] ?? ticketLabel(key),
    value: format(key, value),
    estimate: ESTIMATE_KEY.test(key),
    kind,
  }));
  if (lines.length < 2) return undefined;
  return {
    rows: lines.map((line) => ({
      label: line.label,
      value: line.value,
      kind: receiptKind(line.kind),
    })),
    lines,
    netCents,
  };
}

type TicketDetails = Readonly<Record<string, string | number | boolean>>;

/** Maps a ticket row kind onto the legacy receipt vocabulary. */
function receiptKind(kind: SettlementRowKind): NonNullable<ReceiptRow['kind']> {
  return match(kind)
    .with('net', () => 'total' as const)
    .with('premium', () => 'credit' as const)
    .with('base', () => 'info' as const)
    .with('memo', () => 'info' as const)
    .otherwise(() => 'debit' as const);
}

export type TicketDirection = 'credit' | 'debit' | 'memo';

export interface TicketWaterfallLine {
  readonly key: string;
  readonly label: string;
  readonly cents: number;
  readonly direction: TicketDirection;
  readonly runningCents?: number;
}

export interface TicketCheck {
  readonly componentsCents: number;
  readonly netCents: number;
  readonly differenceCents: number;
  readonly matches: boolean;
}

const CENTS_KEY = /cents/i;
const NOT_A_TOTAL_KEY = /per.?unit|rate|pricePer|pct|percent|multiplier|index/i;
const DEBIT_KEY =
  /discount|dock|fee|shrink|drying|basis|freight|handling|commission|levy|cost|penalt|deduct|payoff|capital|reserve|closing/i;

function ticketDirection(key: string): TicketDirection {
  if (MEMO_KEY.test(key)) return 'memo';
  return DEBIT_KEY.test(key) ? 'debit' : 'credit';
}

function signedCents(key: string, cents: number): number {
  return match(ticketDirection(key))
    .with('memo', () => 0)
    .with('debit', () => -Math.abs(cents))
    .otherwise(() => cents);
}

function ticketLabel(key: string): string {
  const words = key
    .replace(/Cents$/i, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== '');
  if (words.length === 0) return key;
  const [first = '', ...rest] = words;
  return [first.charAt(0).toUpperCase() + first.slice(1), ...rest].join(' ');
}

function centsEntries(
  details: TicketDetails,
): readonly (readonly [string, number])[] {
  return Object.entries(details).filter(
    (entry): entry is [string, number] =>
      typeof entry[1] === 'number' &&
      Number.isFinite(entry[1]) &&
      CENTS_KEY.test(entry[0]) &&
      !NOT_A_TOTAL_KEY.test(entry[0]),
  );
}

/**
 * Itemizes every cents-valued detail in key order, with the sign taken from
 * the field name. Per-unit values are dropped so they never pollute a total.
 */
export function ticketWaterfall(
  details: TicketDetails | undefined,
): readonly TicketWaterfallLine[] {
  if (details === undefined) return [];
  const entries = centsEntries(details);
  const wholeCents = entries.every(([, cents]) => Number.isInteger(cents));
  let runningCents = 0;
  return entries.map(([key, cents]) => {
    runningCents += signedCents(key, cents);
    return {
      key,
      label: ticketLabel(key),
      cents,
      direction: ticketDirection(key),
      ...(wholeCents ? { runningCents } : {}),
    };
  });
}

/**
 * Compares the signed component lines with the engine's net field. Returns
 * undefined when there is no net field, fewer than two components, or any
 * value is not a whole number of cents (mixed units are never guessed).
 */
export function ticketCheck(
  details: TicketDetails | undefined,
): TicketCheck | undefined {
  if (details === undefined) return undefined;
  const entries = centsEntries(details);
  const nets = entries.filter(([key]) => NET_KEY.test(key));
  const net =
    nets.find(([key]) => /^netCents$/i.test(key)) ??
    nets.find(([key]) => /^cashProceedsCents$/i.test(key)) ??
    nets.find(([key]) => /^netCashCents$/i.test(key)) ??
    nets[0];
  if (net === undefined) return undefined;
  const components = entries.filter(
    ([key]) => !NET_KEY.test(key) && ticketDirection(key) !== 'memo',
  );
  if (components.length < 2) return undefined;
  if (![net, ...components].every(([, cents]) => Number.isInteger(cents))) {
    return undefined;
  }
  const componentsCents = components.reduce(
    (sum, [key, cents]) => sum + signedCents(key, cents),
    0,
  );
  const netCents = net[1];
  const differenceCents = componentsCents - netCents;
  return {
    componentsCents,
    netCents,
    differenceCents,
    matches: Math.abs(differenceCents) <= 1,
  };
}

const EXPLANATIONS: readonly (readonly [RegExp, string])[] = [
  [/gross/i, 'Gross is quantity × price before any deductions.'],
  [/price/i, 'The price per unit the engine quoted for this lot at sale time.'],
  [
    /basis/i,
    'Basis is the local adjustment to the futures price (freight, demand, quality).',
  ],
  [
    /discount|dock/i,
    'Quality discount: grade, moisture, damage or foreign material.',
  ],
  [
    /shrink/i,
    'Shrink is grain volume lost as moisture is removed and during handling.',
  ],
  [
    /dry/i,
    'Drying charges cover removing moisture down to the buyer standard.',
  ],
  [
    /fee|handling/i,
    'Handling or service fee charged per unit by the elevator.',
  ],
  [/freight|haul/i, 'Freight is the cost of moving the load to the buyer.'],
  [/commission|levy/i, 'Commission or levy taken by the marketing channel.'],
  [
    /net|proceeds|payable/i,
    'Net is what is left after every deduction. This is what posts to cash or receivable.',
  ],
  [
    /test.?weight/i,
    'Test weight measures grain density; low values can reduce the grade.',
  ],
  [
    /protein/i,
    'Protein can earn a premium or a discount depending on the buyer.',
  ],
  [
    /mycotoxin|don/i,
    'Mycotoxin risk can downgrade or reject a load; inspect before hauling.',
  ],
];

/** Plain-language explanation for an engine ticket detail key. */
export function explainTicketLine(key: string): string | undefined {
  for (const [pattern, text] of EXPLANATIONS) {
    if (pattern.test(key)) return text;
  }
  return undefined;
}

/**
 * Names the settlement path behind a tool, so a seed ticket says it settled
 * through the specialty path instead of reading as a grain default.
 */
export function settlementPathLabel(toolName: string): string | undefined {
  if (toolName === 'settle_specialty_contract') return 'Specialty path';
  if (toolName === 'settle_florist_demand') return 'Florist channel';
  if (toolName === 'sell_forage') return 'Forage sale';
  return undefined;
}
