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
  Record<string, Scalar | readonly Scalar[] | NestedDetails>
>;

/**
 * Every settlement-shaped detail as a receipt line, even when the engine
 * published no net. A nonzero value is kept; a zero is dropped unless it is a
 * net or a named receipt line, and only absent keys never appear. The basis is
 * the caller's: a preview is an estimate, a committed receipt is settled, and a
 * key the engine marks as an estimate keeps that label.
 */
export function receiptLinesFromDetails(
  details: SettlementDetails | undefined,
  basis: 'settled' | 'estimate' = 'settled',
): readonly ToolReceiptLine[] {
  if (details === undefined) return [];
  // Order the receipt like the preview ticket: base price first, then
  // adjustments, premiums, memo lines and fees, with the net last, so a
  // committed receipt reconciles in the same vocabulary as its preview.
  const lines: ToolReceiptLine[] = flattenDetails(details)
    .filter(([key, value]) => isReceiptLineKey(key, value) && keepRow(key, value))
    .map(([key, value]) => ({
      label: LABELS[key] ?? ticketLabel(key),
      value: format(key, value),
      kind: rowKind(key),
      basis: ESTIMATE_KEY.test(key) ? 'estimate' : basis,
    }));
  // An itemized ticket the engine already split into lines is kept verbatim;
  // joining it into one blob would lose the line-by-line reconciliation.
  const ticketLines = details['ticketLines'];
  if (Array.isArray(ticketLines)) {
    ticketLines.forEach((line, index) => {
      if (typeof line !== 'string' || line.trim() === '') return;
      lines.push({
        label: `Ticket line ${index + 1}`,
        value: line,
        kind: 'base',
        basis,
      });
    });
  }
  // Absent is not zero: a gate the engine says it did not publish is named
  // on the receipt instead of silently reading as a zero or a blank.
  for (const entry of notPublishedEntries(details)) {
    lines.push({ label: 'Not published', value: entry, kind: 'memo', basis });
  }
  // Ticket lines and not-published entries join the same kind order, so the
  // net row still settles last on every receipt.
  return [...lines].sort(
    (left, right) =>
      KIND_ORDER[left.kind ?? 'base'] - KIND_ORDER[right.kind ?? 'base'],
  );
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
  /** Engine's completeness mark: `complete`, `partial` or absent. */
  readonly namedReceipt?: string;
  /** Gates the engine explicitly said it did not publish. */
  readonly notPublished: readonly string[];
  /** True when the engine cut the detail payload. */
  readonly truncated: boolean;
}

/**
 * Named receipt fields the session endpoint publishes explicitly. They are
 * itemized even when their key would not match the legacy money regex, so a
 * quote can be compared line-for-line with the settlement.
 */
const NAMED_RECEIPT_KEYS = new Set([
  'replantQuote',
  'bestNet',
  'capOutcome',
  'replantRecommendation',
  'before',
  'after',
  'settled',
  'estimate',
  'posted',
  'due',
  // Domain outcomes the engine publishes as a short label or flag rather than
  // settlement-shaped money: operational deltas and protection decisions.
  'kept',
  'restored',
  'residualRisk',
  'lateApplication',
  'noCharge',
  'seedbankPct',
  'resistance',
  'qualityBand',
  'milkBand',
  'breachPriceCents',
  'acknowledgement',
  'defect',
  'fieldAccess',
  'moistureAtTime',
  'compactionBeforePct',
  'compactionAfterPct',
  'implementWeightLb',
  'rainfallMm',
  'regime',
  'requestedDays',
]);
const NAMED_CENTS_KEYS = new Set([
  'replantQuote',
  'bestNet',
  'before',
  'after',
  'settled',
  'estimate',
  'posted',
  'due',
  'capOutcome',
]);
const isReceiptKey = (key: string, value: Scalar): boolean => {
  if (NOISE_KEY.test(key)) return false;
  if (
    SETTLEMENT_KEY.test(key) ||
    DOMAIN_DETAIL_KEY.test(key) ||
    NAMED_RECEIPT_KEYS.has(key)
  ) {
    return true;
  }
  // A long, human-readable sentence is a decision line the engine wrote for
  // the player (residual risk, late application, no-charge confirmation).
  return typeof value === 'string' && isSentence(value);
};

/**
 * Non-money outcome keys a per-tool receipt itemizes (weather, integrity,
 * protection and field-access outcomes). They sit apart from the settlement
 * money vocabulary so a zero or short label on one is never dropped as noise.
 */
const DOMAIN_DETAIL_KEY =
  /weather|rainfall|rain\b|precip|^mm$|regime|forecast|snow|humidity|temperature|temp\b|tminc|tmaxc|et0|solar|wind|residual|late.?application|seedbank|resistance|defect|condition|field.?access|complaint|off.?target|standing|restored|kept|breach|acknowledg|compaction|implement|moisture.?at|sugar|tare|quality.?band|milk|growth.?stage|lactation|inventory.?unit|price.?unit/i;

function isSentence(value: string): boolean {
  const text = value.trim();
  return (
    text.split(/\s+/).length >= 4 &&
    /[a-z]/.test(text) &&
    !/^[A-Z0-9_.:-]+$/.test(text)
  );
}

/** Keys that name the envelope, not a line of the deal. */
const NOISE_KEY =
  /^(message|code|status|phase|ok|truncated|namedReceipt|notPublished|id|ids|tool|toolName|action|kind|unit|enablingTool)$/i;

/** Identifier keys are references, not receipt lines. */
const IDENTIFIER_KEY = /(?:^id$|_id$|Id$|Ids$|_ids$|Ref$|_ref$|Refs$|_refs$)/;

/**
 * A per-tool receipt keeps every bounded scalar the engine published except
 * envelope noise and identifier references, so domain outcomes (downtime,
 * return days, assay values) stop being filtered out as non-settlement keys.
 */
const isReceiptLineKey = (key: string, value: Scalar): boolean => {
  if (NOISE_KEY.test(key) || IDENTIFIER_KEY.test(key)) return false;
  if (isReceiptKey(key, value)) return true;
  if (typeof value === 'string') return value.trim() !== '';
  return Number.isFinite(value);
};

const SETTLEMENT_KEY =
  /cents|price|quantity|qty|bushel|pct|percent|shrink|discount|basis|fee|premium|net|proceed|payable|payout|revenue|indemnity|commission|checkoff|storage|handling|freight|drying|moisture|dock|levy|charge|tax|gross|amount|total|deduct|penalt|adjust|payback|kwh|kilowatt|multiplier|gallon|litre|liter|kg|lb|pound|ton|tonne|acre|head|hours?|days?|score|factor|band|delta|gain|loss|yield|rate|protein|fat|credit|deposit|refund|balance|cost|value|weight|grade|withheld|released|escrow|dressing|dressed|carcass|liveweight|productyield|damage|advisor|adviser|gate|blockedoutlet/i;
const ESTIMATE_KEY =
  /estimat|project|forecast|indicative|advisory|provisional|quot|payback|annualrevenue/i;
const NET_KEY =
  /net|proceed|payable|payout|revenue|indemnity|payment|refund/i;
const PREMIUM_KEY = /premium|bonus|incentive|multiplier/i;
const FEE_KEY =
  /fee|handling|freight|commission|checkoff|storage|cost|levy|charge|tax|drying|toll|payoff|capital|reserve|closing|transport|trucking|hauling|delivery|fuel|diesel|labou?r|packing/i;
const ADJUSTMENT_KEY =
  /basis|discount|dock|shrink|moisture|grade|damage|foreign|test.?weight|adjust|penalt|deduct/i;
/**
 * Non-cash lines: a cost basis, a paper gain, a liability or a NAV move is
 * shown on the ticket but never counted as money in or out.
 */
const MEMO_KEY =
  /costbasis|bookbasis|capitalgain|navdelta|bookvalue|liabilit|equity|apprais|gain|loss|seedbank|resistance/i;

function keepRow(key: string, value: Scalar): boolean {
  // A published zero on a fee, premium, adjustment or memo is noise, not a
  // deal; a zero base price or net still tells the player something.
  if (value !== 0) return true;
  const kind = rowKind(key);
  return kind === 'net' || kind === 'base' || NAMED_RECEIPT_KEYS.has(key);
}

function notPublishedEntries(details: SettlementDetails): string[] {
  const omitted = details['notPublished'];
  if (Array.isArray(omitted)) return omitted.map(String);
  return typeof omitted === 'string' && omitted.length > 0
    ? omitted
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part !== '')
    : [];
}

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
  proteinPct: 'Protein',
  moisturePct: 'Moisture',
  germinationPct: 'Germination',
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
  priceCentsPerUnit: 'Price per unit',
  deliveredQuantity: 'Delivered quantity',
  scaleShrinkQuantity: 'Scale shrink',
  shortfallQuantity: 'Shortfall',
  settlementCents: 'Settlement',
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
  transportCents: 'Transport',
  gainCents: 'Gain (memo)',
  lossCents: 'Loss (memo)',
  exportKwh: 'Exported',
  accumulatedExportKwh: 'Exported this year',
  eggHousingPremium: 'Egg housing premium',
  eggShellQualityMultiplier: 'Egg shell quality',
  honeyGradeMultiplier: 'Honey grade',
  honeyBuyerPriceMultiplier: 'Honey buyer price',
  certificationPremiumPct: 'Certification premium',
  storageLossPct: 'Storage loss',
  fuelGallons: 'Fuel',
  payoutCents: 'Payout',
  basePayoutCents: 'Base payout',
  revenueCents: 'Revenue',
  indemnityCents: 'Indemnity',
  paymentCents: 'Payment',
  digestateKg: 'Digestate',
  breakEvenPressure: 'Break-even pressure',
  buyerStandingPremiumPct: 'Buyer standing premium',
  replantQuote: 'Replant quote',
  bestNet: 'Best net',
  capOutcome: 'Cap outcome',
  replantRecommendation: 'Replant recommendation',
  before: 'Before',
  after: 'After',
  settled: 'Settled',
  estimate: 'Estimate',
  posted: 'Posted',
  due: 'Due',
  residualRisk: 'Residual risk',
  lateApplication: 'Late application',
  noCharge: 'No charge',
  seedbankPct: 'Seedbank change',
  resistance: 'Resistance',
  feedFallbackCents: 'Feed fallback',
  failedLotDiscountCents: 'Failed-lot discount',
  capNote: 'Cap note',
  withheldPayCents: 'Pay withheld',
  withheldCents: 'Withheld',
  releasedPayCents: 'Pay released',
  releasedCents: 'Released',
  dressingPct: 'Dressing percentage',
  carcassWeightLb: 'Carcass weight',
  liveWeightLb: 'Live weight',
  productYieldPct: 'Product yield',
  escrowCents: 'In escrow',
  kept: 'Kept',
  restored: 'Restored',
  breachPriceCents: 'Breach price',
  acknowledgement: 'Acknowledgement',
  qualityBand: 'Quality band',
  milkBand: 'Milk band',
  rainfallMm: 'Rainfall',
  regime: 'Weather regime',
  requestedDays: 'Requested days',
  defect: 'Defect',
  fieldAccess: 'Field access',
  moistureAtTime: 'Moisture at time',
  compactionBeforePct: 'Compaction before',
  compactionAfterPct: 'Compaction after',
  implementWeightLb: 'Implement weight',
  productQualityMultiplier: 'Product quality',
  weanedHeadPremiumCents: 'Weaned head premium',
  quantitySold: 'Quantity sold',
  bookValueCents: 'Book value (memo)',
  milkFatPct: 'Milk fat',
  milkProteinPct: 'Milk protein',
  milkComponentMultiplier: 'Milk component',
  milkSccDiscount: 'SCC discount',
  milkNetPriceMultiplier: 'Milk net multiplier',
  milkSpoilageShare: 'Milk spoilage',
  milkGrade: 'Milk grade',
  inventoryUnit: 'Inventory unit',
  priceUnit: 'Price unit',
  growthStage: 'Growth stage',
  coinsurancePct: 'Coinsurance share',
  coinsurancePayoutCents: 'Coinsurance payout',
  requiredCents: 'Required coverage',
  carriedCents: 'Carried coverage',
  deductibleCents: 'Deductible',
  annualCapCents: 'Annual cap',
  annualRemainingCents: 'Annual remaining',
  documentedLossCents: 'Documented loss',
};

function format(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key) || NAMED_CENTS_KEYS.has(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  if (/multiplier|factor/i.test(key)) return `×${rounded}`;
  // A unitless premium (such as the egg housing premium) is a multiplier on
  // the price rather than money; a cents or pct premium is formatted above.
  if (/premium$/i.test(key)) return `×${rounded}`;
  if (/discount$/i.test(key)) return `×${rounded}`;
  if (/kwh|kilowatt/i.test(key)) return `${rounded} kWh`;
  if (/gallon/i.test(key)) return `${rounded} gal`;
  if (/litre|liter/i.test(key)) return `${rounded} L`;
  // The engine's coinsurance read is a 0-1 share even though its key ends in
  // `Pct`; show it as a real percentage rather than 0.8%.
  if (key === 'coinsurancePct') return `${Math.round(value * 1000) / 10}%`;
  if (/pct|percent/i.test(key)) return `${rounded}%`;
  if (/share$/i.test(key)) return `${Math.round(value * 1000) / 10}%`;
  if (/bushel|[a-z]bu$/i.test(key)) return `${rounded} bu`;
  if (/kg/i.test(key)) return `${rounded} kg`;
  if (/mm$|millimet/i.test(key)) return `${rounded} mm`;
  if (/lb|pound/i.test(key)) return `${rounded} lb`;
  if (/ton|tonne/i.test(key)) return `${rounded} t`;
  if (/acre/i.test(key)) return `${rounded} ac`;
  if (/head/i.test(key)) return `${rounded} head`;
  if (/score/i.test(key)) return `${rounded}/100`;
  if (/^(t)?(min|max|mean)?c$|temperaturec$/i.test(key)) return `${rounded} °C`;
  if (/wind.*ms$/i.test(key)) return `${rounded} m/s`;
  if (/hours?/i.test(key)) return `${rounded} h`;
  if (/days?/i.test(key)) return `${rounded} d`;
  if (/years/i.test(key)) return `${rounded} years`;
  return String(rounded);
}

function isScalar(value: unknown): value is Scalar {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

/**
 * Merges scalar entries from the flat record with nested records (such as
 * `settlement`, `ticket` or gate-verdict maps). Dotted keys like
 * `settlement.netCents` are treated as the nested form they describe. The
 * first value for a leaf key wins, so a flat key keeps precedence over the
 * same key nested below it.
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
    if (isScalar(value)) continue;
    if (Array.isArray(value)) {
      // A per-contract settlement ships as a list of row records; itemize its
      // scalar columns so shrink, drying and shortfall reach the receipt.
      for (const item of value) {
        if (item === null || typeof item !== 'object') continue;
        for (const [nestedKey, nestedValue] of Object.entries(item)) {
          if (isScalar(nestedValue)) add(nestedKey, nestedValue);
        }
      }
      continue;
    }
    if (value === null || typeof value !== 'object') continue;
    for (const [nestedKey, nestedValue] of Object.entries(value)) {
      if (isScalar(nestedValue)) add(nestedKey, nestedValue);
    }
  }
  return [...merged.entries()];
}

function rowKind(key: string): SettlementRowKind {
  if (key === 'replantRecommendation' || key === 'capOutcome') return 'memo';
  if (NET_KEY.test(key)) return 'net';
  if (MEMO_KEY.test(key)) return 'memo';
  if (PREMIUM_KEY.test(key)) return 'premium';
  if (FEE_KEY.test(key)) return 'fee';
  if (ADJUSTMENT_KEY.test(key)) return 'adjustment';
  return 'base';
}

function netRank(key: string): number {
  return /net.*cents|proceeds|payable|payout|revenue|payment|indemnity/i.test(key)
    ? 1
    : 0;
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
    cents.find(([key]) => /^netCashCents$/i.test(key)) ??
    cents.find(([key]) => /^payoutCents$/i.test(key)) ??
    cents.find(([key]) => /^revenueCents$/i.test(key)) ??
    cents.find(([key]) => /^paymentCents$/i.test(key));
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
  const entries = flattenDetails(details).filter(
    ([key, value]) => isReceiptKey(key, value) && keepRow(key, value),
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
  const named = details['namedReceipt'];
  const notPublished = notPublishedEntries(details);
  return {
    rows: lines.map((line) => ({
      label: line.label,
      value: line.value,
      kind: receiptKind(line.kind),
    })),
    lines,
    netCents,
    ...(typeof named === 'string' ? { namedReceipt: named } : {}),
    notPublished,
    truncated: details['truncated'] === true || named === 'partial',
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
  /discount|dock|fee|shrink|drying|basis|freight|handling|commission|levy|cost|penalt|deduct|payoff|capital|reserve|closing|transport|trucking|hauling|fuel|diesel|labou?r|packing/i;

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

export function ticketLabel(key: string): string {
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
