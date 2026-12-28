import { unique } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Game logic#Land plan]]
type Scalar = string | number | boolean;
type Facts = Readonly<Record<string, Scalar>>;

/** One land parcel with the tenure, rent, owner and expiry it reports. */
export interface ParcelRow {
  readonly id: string;
  readonly label?: string;
  readonly acres?: number;
  readonly tenure?: string;
  readonly soilClass?: string;
  readonly rentCentsPerAcre?: number;
  readonly owner?: string;
  readonly expiresDay?: number;
  /** Productivity index / CSR the parcel publishes, when present. */
  readonly productivityIndex?: number;
  /** Irrigation or pivot feature named on the parcel. */
  readonly irrigation?: string;
}

/** One lease agreement with its terms and obligation lines. */
export interface LeaseFile {
  readonly id: string;
  readonly label?: string;
  readonly acres?: number;
  readonly rentCents?: number;
  readonly termEndDay?: number;
  readonly noticeDays?: number;
  readonly obligations: readonly string[];
}

/** One easement or conservation enrollment with its encumbrances. */
export interface EasementRow {
  readonly id: string;
  readonly label?: string;
  readonly kind: string;
  readonly acres?: number;
  readonly widthM?: number;
  readonly expiresDay?: number;
  /** Published payment band (e.g. a conservation program tier). */
  readonly paymentBand?: string;
  readonly annualPaymentCents?: number;
  readonly obligations: readonly string[];
}

/** One land auction lot with its bid and reserve. */
export interface AuctionRow {
  readonly id: string;
  readonly label?: string;
  readonly parcelId?: string;
  readonly status?: string;
  readonly openingBidCents?: number;
  readonly reserveCents?: number;
  /** Highest competing neighbour bid per acre, when the lot publishes it. */
  readonly topNeighbourBidCentsPerAcre?: number;
  readonly neighbourBidCount?: number;
  /** Auction window state: open, upcoming or closed, as the engine reports it. */
  readonly isOpen?: boolean;
  readonly windowCode?: string;
  readonly daysUntilClose?: number;
  readonly reserveCentsPerAcre?: number;
  /** Engine soil/cycle reserve guidance, shown instead of the exact reserve. */
  readonly engineReserveCentsPerAcre?: number;
  readonly neighbourBidIncrementPct?: number;
  readonly winAtCentsPerAcre?: number;
}

const PARCEL_KIND = /parcel|tract|acreage/i;
const LEASE_KIND = /lease|agreement|tenancy|rental/i;
const EASEMENT_KIND = /easement|conservation|right.?of.?way/i;
const AUCTION_KIND = /auction|bid/i;

const ACRES_KEY = /acre/i;
const ACRES_EXCLUDE = /rent|payment|price|value|cost|rate/i;
const TENURE_KEY = /tenure|ownership/i;
const SOIL_CLASS_KEY = /soil.*class|soilClass/i;
const RENT_PER_ACRE_KEY = /rent.*acre|acre.*rent/i;
const OWNER_KEY = /owner|lessor|landlord|titleholder/i;
const EXPIRES_KEY = /expir|term.*end|end.?day|lease.*end/i;
const DAY_EXCLUDE = /year/i;
const RENT_KEY = /rent|payment|amount/i;
const RENT_EXCLUDE = /day|date|pct|percent|rate|year|count/i;
const NOTICE_DAYS_KEY = /notice.*days|days.*notice/i;
const WIDTH_KEY = /width/i;
const PARCEL_ID_KEY = /parcel/i;
const STATUS_KEY = /status|state/i;
const OPENING_BID_KEY =
  /opening.*bid|starting.*bid|opening.*price|minimum.*bid/i;
const RESERVE_KEY = /reserve/i;
const DECLARED_KIND = /^(kind|type|enterprise|easementKind)$/i;
const OBLIGATION_KEY =
  /obligation|duty|restriction|requirement|covenant|condition|notice|renewal|clawback/i;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function factsOf(record: EntityRecordView): Facts {
  const facts: Record<string, Scalar> = {};
  for (const [key, value] of Object.entries(record.fields ?? {})) {
    if (typeof value === 'string' || typeof value === 'boolean') {
      facts[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      facts[key] = value;
    }
  }
  return facts;
}

function pickNumber(
  fields: Facts,
  include: RegExp,
  exclude?: RegExp,
): number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (exclude?.test(key) ?? false) continue;
    if (include.test(key)) return value;
  }
  return undefined;
}

function pickString(fields: Facts, include: RegExp): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (
      typeof value === 'string' &&
      value.trim().length > 0 &&
      include.test(key)
    ) {
      return value;
    }
  }
  return undefined;
}

function tenureOf(fields: Facts): string | undefined {
  const explicit = pickString(fields, TENURE_KEY);
  if (explicit !== undefined) return explicit;
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'boolean') continue;
    if (/owned|freehold/i.test(key)) return value ? 'owned' : 'leased';
    if (/leased|rented|tenant/i.test(key)) return value ? 'leased' : 'owned';
  }
  return undefined;
}

function obligationDetails(key: string, fields: Facts): readonly string[] {
  const stem = key.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 6);
  if (stem.length === 0) return [];
  const details: string[] = [];
  for (const [otherKey, otherValue] of Object.entries(fields)) {
    if (otherKey === key) continue;
    const otherStem = otherKey.replace(/[^a-z0-9]/gi, '').toLowerCase();
    if (!otherStem.startsWith(stem)) continue;
    if (/due|deadline/i.test(otherKey) && typeof otherValue === 'number') {
      details.push(`due day ${otherValue}`);
    } else if (/ack/i.test(otherKey)) {
      details.push(
        `acknowledged: ${
          typeof otherValue === 'boolean'
            ? otherValue
              ? 'yes'
              : 'no'
            : otherValue
        }`,
      );
    } else if (/consequence|penalt|clawback|repay/i.test(otherKey)) {
      details.push(`consequence: ${String(otherValue)}`);
    }
  }
  return details;
}

function obligationsOf(fields: Facts): string[] {
  const obligations: string[] = [];
  for (const [key, value] of Object.entries(fields)) {
    if (!OBLIGATION_KEY.test(key)) continue;
    let text: string | undefined;
    if (typeof value === 'string' && value.trim().length > 0) {
      text = `${key}: ${value}`;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      text = `${key}: ${/cents$/i.test(key) ? money(value) : value}`;
    } else if (value === true) {
      text = key;
    }
    if (text === undefined) continue;
    const details = obligationDetails(key, fields);
    obligations.push(
      details.length === 0 ? text : `${text} · ${details.join(' · ')}`,
    );
  }
  return unique(obligations);
}

/** Parcel records with acres, tenure, per-acre rent, owner and expiry when reported. */
export function parcelRows(records: readonly EntityRecordView[]): ParcelRow[] {
  const rows: ParcelRow[] = [];
  for (const record of records) {
    const fields = factsOf(record);
    const acres = pickNumber(fields, ACRES_KEY, ACRES_EXCLUDE);
    const tenure = tenureOf(fields);
    const isParcel =
      PARCEL_KIND.test(record.kind) ||
      (/^land$/i.test(record.kind) &&
        (acres !== undefined || tenure !== undefined));
    if (!isParcel) continue;
    const soilClass = pickString(fields, SOIL_CLASS_KEY);
    const rentCentsPerAcre = pickNumber(fields, RENT_PER_ACRE_KEY);
    const owner = pickString(fields, OWNER_KEY);
    const expiresDay = pickNumber(fields, EXPIRES_KEY, DAY_EXCLUDE);
    const productivityIndex = pickNumber(
      fields,
      /productivity|pindex|^csr$|csr.?rating/i,
    );
    const irrigation = pickString(fields, /irrigation|pivot/i);
    rows.push({
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(acres === undefined ? {} : { acres }),
      ...(tenure === undefined ? {} : { tenure }),
      ...(soilClass === undefined ? {} : { soilClass }),
      ...(rentCentsPerAcre === undefined ? {} : { rentCentsPerAcre }),
      ...(owner === undefined ? {} : { owner }),
      ...(expiresDay === undefined ? {} : { expiresDay }),
      ...(productivityIndex === undefined ? {} : { productivityIndex }),
      ...(irrigation === undefined ? {} : { irrigation }),
    });
  }
  return rows;
}

/** Lease agreements with acres, rent, term end, notice window and obligations. */
export function leaseFiles(records: readonly EntityRecordView[]): LeaseFile[] {
  const files: LeaseFile[] = [];
  for (const record of records) {
    const fields = factsOf(record);
    if (
      pickNumber(fields, OPENING_BID_KEY) !== undefined ||
      pickNumber(fields, RESERVE_KEY) !== undefined
    ) {
      continue;
    }
    const kindMatch = LEASE_KIND.test(record.kind);
    const fieldMatch =
      pickNumber(fields, RENT_KEY, RENT_EXCLUDE) !== undefined &&
      (pickNumber(fields, ACRES_KEY, ACRES_EXCLUDE) !== undefined ||
        pickNumber(fields, NOTICE_DAYS_KEY) !== undefined ||
        pickNumber(fields, EXPIRES_KEY, DAY_EXCLUDE) !== undefined);
    if (!kindMatch && !fieldMatch) continue;
    const acres = pickNumber(fields, ACRES_KEY, ACRES_EXCLUDE);
    const rentCents = pickNumber(fields, RENT_KEY, RENT_EXCLUDE);
    const termEndDay = pickNumber(fields, EXPIRES_KEY, DAY_EXCLUDE);
    const noticeDays = pickNumber(fields, NOTICE_DAYS_KEY);
    files.push({
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(acres === undefined ? {} : { acres }),
      ...(rentCents === undefined ? {} : { rentCents }),
      ...(termEndDay === undefined ? {} : { termEndDay }),
      ...(noticeDays === undefined ? {} : { noticeDays }),
      obligations: obligationsOf(fields),
    });
  }
  return files;
}

/** Easement and conservation records with acres, width, expiry and obligations. */
export function easementRows(
  records: readonly EntityRecordView[],
): EasementRow[] {
  const rows: EasementRow[] = [];
  for (const record of records) {
    const fields = factsOf(record);
    const declared = pickString(fields, DECLARED_KIND);
    const kind = EASEMENT_KIND.test(record.kind)
      ? (declared ?? record.kind)
      : declared !== undefined && EASEMENT_KIND.test(declared)
        ? declared
        : undefined;
    if (kind === undefined) continue;
    const acres = pickNumber(fields, ACRES_KEY, ACRES_EXCLUDE);
    const width = pickNumber(fields, WIDTH_KEY);
    const widthM = width === undefined ? undefined : round2(width);
    const expiresDay = pickNumber(fields, EXPIRES_KEY, DAY_EXCLUDE);
    const paymentBand = pickString(fields, /payment.*band|band.*payment/i);
    const annualPaymentCents = pickNumber(
      fields,
      /annual.?payment|payment.*cents|paymentCents/i,
    );
    rows.push({
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      kind,
      ...(acres === undefined ? {} : { acres }),
      ...(widthM === undefined ? {} : { widthM }),
      ...(expiresDay === undefined ? {} : { expiresDay }),
      ...(paymentBand === undefined ? {} : { paymentBand }),
      ...(annualPaymentCents === undefined ? {} : { annualPaymentCents }),
      obligations: obligationsOf(fields),
    });
  }
  return rows;
}

/** Land auction lots with the parcel, status, opening bid and reserve they report. */
export function auctionRows(
  records: readonly EntityRecordView[],
): AuctionRow[] {
  const rows: AuctionRow[] = [];
  for (const record of records) {
    const fields = factsOf(record);
    const openingBidCents = pickNumber(fields, OPENING_BID_KEY);
    const reserveCents = pickNumber(fields, RESERVE_KEY);
    const isAuction =
      AUCTION_KIND.test(record.kind) ||
      openingBidCents !== undefined ||
      reserveCents !== undefined;
    if (!isAuction) continue;
    const parcelId = pickString(fields, PARCEL_ID_KEY);
    const status = pickString(fields, STATUS_KEY);
    const topNeighbourBidCentsPerAcre = pickNumber(
      fields,
      /top.?neighbour.?bid/i,
    );
    const neighbourBidCount = pickNumber(fields, /neighbour.?bid.?count/i);
    const isOpen =
      typeof fields['isOpen'] === 'boolean' ? fields['isOpen'] : undefined;
    const windowCode = pickString(fields, /window.?code/i);
    const daysUntilClose = pickNumber(fields, /days.?until.?close/i);
    const reserveCentsPerAcre = pickNumber(fields, /reserve.?cents.?per.?acre/i);
    const neighbourBidIncrementPct = pickNumber(
      fields,
      /neighbour.?bid.?increment.?pct/i,
    );
    const winAtCentsPerAcre = pickNumber(fields, /win.?at.?cents.?per.?acre/i);
    rows.push({
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(parcelId === undefined ? {} : { parcelId }),
      ...(status === undefined ? {} : { status }),
      ...(openingBidCents === undefined ? {} : { openingBidCents }),
      ...(reserveCents === undefined ? {} : { reserveCents }),
      ...(topNeighbourBidCentsPerAcre === undefined
        ? {}
        : { topNeighbourBidCentsPerAcre }),
      ...(neighbourBidCount === undefined ? {} : { neighbourBidCount }),
      ...(isOpen === undefined ? {} : { isOpen }),
      ...(windowCode === undefined ? {} : { windowCode }),
      ...(daysUntilClose === undefined ? {} : { daysUntilClose }),
      ...(reserveCentsPerAcre === undefined ? {} : { reserveCentsPerAcre }),
      ...(neighbourBidIncrementPct === undefined
        ? {}
        : { neighbourBidIncrementPct }),
      ...(winAtCentsPerAcre === undefined ? {} : { winAtCentsPerAcre }),
    });
  }
  return rows;
}
