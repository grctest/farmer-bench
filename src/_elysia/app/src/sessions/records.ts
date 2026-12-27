import type { UnknownRecord } from 'type-fest';
import {
  commodityCycleIndex,
  neighbourAuctionBids,
} from '../../../../farmbench/engine/lease-engine.ts';
import { observationCatalogBundle } from '../../../../farmbench/engine/observe-views.ts';
import { listNonCropPolicies } from '../../../../farmbench/engine/non-crop-insurance.ts';
import type { FarmState } from '../benchmark.ts';

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Records and leaderboard#Entity records]]
export interface EntityRecord {
  readonly kind: string;
  readonly id: string;
  readonly label?: string;
  readonly detail?: string;
  readonly fields?: Readonly<Record<string, string | number | boolean>>;
  readonly links?: readonly string[];
  readonly carriers?: readonly { field: string; targetId: string }[];
  /** Bounded scalar values from nested blocks, linked to their child record. */
  readonly nested?: readonly { field: string; value: string | number | boolean; recordId?: string }[];
}

const MAX_RECORDS = 800;
const MAX_DEPTH = 8;
const MAX_ARRAY = 200;
const MAX_NODES = 20_000;

const SKIP_KEYS: ReadonlySet<string> = new Set([
  'ledger',
  'events',
  'notices',
  'scheduled',
  'memory',
  'evidence',
  'reputation',
  'climate',
  'runConfig',
  'clock',
  'configId',
  'schemaVersion',
]);

const LABEL_KEYS = [
  'name',
  'label',
  'title',
  'kind',
  'role',
  'speciesId',
  'productId',
  'cropId',
  'status',
  'fieldId',
  'herdId',
] as const;

const DETAIL_KEYS = [
  'status',
  'condition',
  'head',
  'acres',
  'cropId',
  'quantity',
  'unit',
  'balanceCents',
  'capacityHead',
  'skill',
  'severity',
  'phase',
  'day',
  'dueDay',
  'daysUntil',
] as const;

const KIND_ALIASES: Readonly<Record<string, string>> = {
  livestock: 'herd',
  inventory: 'lot',
  labour: 'worker',
  machinery: 'machine',
  leases: 'lease',
  contracts: 'contract',
  applications: 'application',
  positions: 'position',
  tickets: 'ticket',
  settlements: 'settlement',
  listings: 'listing',
};

function kindFor(key: string): string {
  const direct = KIND_ALIASES[key];
  if (direct !== undefined) return direct;
  const singularKey = singular(key);
  return KIND_ALIASES[singularKey] ?? singularKey;
}

/** Generic containers keep the parent kind instead of becoming `record`. */
const GENERIC_CONTAINER = /^(records?|entries|items|rows|list)$/i;

/**
 * Feature kinds for the second-stage systems. The same key (`facilities`,
 * `lines`, `batches`) means different things under different parents, so the
 * parent kind decides the projected kind instead of a key-only regex.
 */
const PARENT_KIND_OVERRIDES: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  manureStorage: {
    facilities: 'manureFacility',
    windrows: 'compostWindrow',
    hauls: 'manureHaul',
  },
  valueAdded: { lines: 'processingLine', batches: 'processingBatch' },
  compliance: { manureApplicationRecords: 'manureApplication' },
};

function childKind(key: string, parentKind: string): string {
  const override = PARENT_KIND_OVERRIDES[parentKind]?.[key];
  if (override !== undefined) return override;
  return GENERIC_CONTAINER.test(key) ? parentKind : kindFor(key);
}

function singular(key: string): string {
  if (key.endsWith('ies')) return `${key.slice(0, -3)}y`;
  if (key.endsWith('ses')) return key.slice(0, -2);
  if (key.endsWith('s')) return key.slice(0, -1);
  return key;
}

function camel(kind: string): string {
  return kind
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/**
 * Ids that describe what a record is rather than which record it is. A nested
 * perennial block has only `cropId`, so naming it after the crop collapsed two
 * orchards into one record; the enclosing field id is the real identity.
 */
const DESCRIPTIVE_ID_KEY =
  /^(crop|species|product|variety|cultivar|breed|kind|type|role|category|status)Id$/i;

function idOf(
  record: UnknownRecord,
  kind: string,
  parentId?: string,
): string | undefined {
  const direct = record['id'];
  if (typeof direct === 'string' && direct.length > 0) return direct;
  for (const key of [`${kind}Id`, `${camel(kind)}Id`, `${kind}_id`]) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  let descriptive: string | undefined;
  for (const [key, value] of Object.entries(record)) {
    if (!/id$/i.test(key) || typeof value !== 'string' || value.length === 0) {
      continue;
    }
    if (!DESCRIPTIVE_ID_KEY.test(key)) return value;
    descriptive ??= value;
  }
  if (descriptive === undefined) return undefined;
  return parentId ?? descriptive;
}

function labelOf(record: UnknownRecord): string | undefined {
  for (const key of LABEL_KEYS) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

// Named views need a full receipt/decision line set, not a 14-key truncation
// that silently drops the quoted and settled values a player must compare.
const MAX_FIELDS = 40;
const MAX_LINKS = 12;
const MAX_NESTED_FIELDS = 24;
const MAX_NESTED_DEPTH = 3;

/**
 * Fields that must survive any cap because they carry named decision and
 * receipt lines (quote vs settlement, cap outcome, gate reason).
 */
const PRIORITY_FIELD_KEYS: ReadonlySet<string> = new Set([
  'replantQuote',
  'bestNet',
  'capOutcome',
  'replantCostCentsPerAcre',
  'netBenefitCentsPerAcre',
  'recoveredValueCentsPerAcre',
  'provisionalUnhaircutValueCents',
  'provisionalHaircutPct',
  'provisional',
  'recommendation',
  'feasible',
  'before',
  'after',
  'settled',
  'estimate',
  'posted',
  'netCents',
  'netQuoteCents',
  'quoteCents',
  'postedCents',
  'settledCents',
  'priceCentsPerUnit',
  'strikeCentsPerUnit',
  'decision',
  'reason',
  'code',
  'status',
  'stage',
  'day',
  'dueDay',
  'stamp',
  'fieldId',
  'herdId',
  'cropId',
  'acres',
]);

function linksOf(record: UnknownRecord, id: string): string[] | undefined {
  const links: string[] = [];
  const push = (value: unknown): void => {
    if (typeof value !== 'string' || value.length === 0 || value === id) return;
    if (links.length >= MAX_LINKS || links.includes(value)) return;
    links.push(value);
  };
  for (const [key, value] of Object.entries(record)) {
    if (!/(^|_)ids?$/i.test(key) && !/Ids?$/.test(key)) continue;
    if (Array.isArray(value)) {
      for (const entry of value) push(entry);
    } else {
      push(value);
    }
  }
  return links.length === 0 ? undefined : links;
}

/**
 * The same id references as `linksOf`, each kept with the persisted field that
 * carries it. A chain hop is drawn from this pair, never from shared id text.
 */
function carriersOf(
  record: UnknownRecord,
  id: string,
): { field: string; targetId: string }[] | undefined {
  const carriers: { field: string; targetId: string }[] = [];
  const seen = new Set<string>();

  const push = (field: string, value: unknown): void => {
    if (typeof value !== 'string' || value.length === 0 || value === id) return;
    if (carriers.length >= MAX_LINKS || seen.has(`${field}:${value}`)) return;
    seen.add(`${field}:${value}`);
    carriers.push({ field, targetId: value });
  };
  for (const [key, value] of Object.entries(record)) {
    if (!/(^|_)ids?$/i.test(key) && !/Ids?$/.test(key)) continue;
    if (Array.isArray(value)) {
      for (const entry of value) push(key, entry);
    } else {
      push(key, value);
    }
  }
  return carriers.length === 0 ? undefined : carriers;
}

function fieldsOf(
  record: UnknownRecord,
): Record<string, string | number | boolean> | undefined {
  const fields: Record<string, string | number | boolean> = {};
  const entries = Object.entries(record);
  // Named fields first, so a high-cardinality record cannot push the receipt
  // and decision lines past the cap.
  const ordered = [
    ...entries.filter(([key]) => PRIORITY_FIELD_KEYS.has(key)),
    ...entries.filter(([key]) => !PRIORITY_FIELD_KEYS.has(key)),
  ];
  for (const [key, value] of ordered) {
    if (Object.keys(fields).length >= MAX_FIELDS) break;
    if (typeof value === 'string') {
      if (value.length === 0 || value.length > 120) continue;
      fields[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      fields[key] = value;
    } else if (typeof value === 'boolean') {
      fields[key] = value;
    }
  }
  return Object.keys(fields).length === 0 ? undefined : fields;
}

/**
 * Scalar values inside nested blocks, kept with their dotted path and the id
 * of the child record that carries them. A nested `replant.quoteCents` now
 * reaches the screen even when the parent record has no such top-level key.
 */
function nestedOf(
  record: UnknownRecord,
  kind: string,
  parentId: string,
): NonNullable<EntityRecord['nested']> | undefined {
  const nested: {
    field: string;
    value: string | number | boolean;
    recordId?: string;
  }[] = [];
  const visit = (value: unknown, path: string, depth: number): void => {
    if (nested.length >= MAX_NESTED_FIELDS || depth > MAX_NESTED_DEPTH) return;
    if (value === null || value === undefined) return;
    if (typeof value === 'string') {
      if (value.length > 0 && value.length <= 120) {
        nested.push({ field: path, value });
      }
      return;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      nested.push({ field: path, value });
      return;
    }
    if (typeof value === 'boolean') {
      nested.push({ field: path, value });
      return;
    }
    if (typeof value !== 'object') return;
    if (Array.isArray(value)) {
      for (const [index, item] of value.slice(0, MAX_NESTED_FIELDS).entries()) {
        visit(item, `${path}.${index}`, depth + 1);
      }
      return;
    }
    const child = value as UnknownRecord;
    const childId = idOf(child, childKind(path.split('.').at(-1) ?? kind, kind), parentId);
    for (const [key, entry] of Object.entries(child)) {
      if (SKIP_KEYS.has(key) || /seed/i.test(key)) continue;
      visit(entry, `${path}.${key}`, depth + 1);
    }
    if (childId !== undefined && childId !== parentId) {
      for (const item of nested) {
        if (item.field.startsWith(`${path}.`) && item.recordId === undefined) {
          item.recordId = childId;
        }
      }
    }
  };
  for (const [key, value] of Object.entries(record)) {
    if (SKIP_KEYS.has(key) || /seed/i.test(key)) continue;
    if (value === null || value === undefined || typeof value !== 'object') {
      continue;
    }
    visit(value, key, 1);
  }
  return nested.length === 0 ? undefined : nested;
}

function detailOf(record: UnknownRecord): string | undefined {
  const parts: string[] = [];
  for (const key of DETAIL_KEYS) {
    const value = record[key];
    if (typeof value === 'string' || typeof value === 'number') {
      parts.push(`${key}=${String(value)}`);
    }
  }
  return parts.length === 0 ? undefined : parts.slice(0, 4).join(' · ');
}

export function collectEntityRecords(state: FarmState): EntityRecord[] {
  const out: EntityRecord[] = [];
  const seenIds = new Set<string>();
  const seenObjects = new WeakSet<object>();
  let nodes = 0;

  const walk = (
    value: unknown,
    kind: string,
    depth: number,
    parentId?: string,
  ): void => {
    if (nodes > MAX_NODES || out.length >= MAX_RECORDS || depth > MAX_DEPTH) {
      return;
    }
    nodes += 1;
    if (Array.isArray(value)) {
      for (const item of value.slice(0, MAX_ARRAY)) {
        walk(item, kind, depth + 1, parentId);
      }
      return;
    }
    if (typeof value !== 'object' || value === null) return;
    if (seenObjects.has(value)) return;
    seenObjects.add(value);
    const record = value as UnknownRecord;
    const id = idOf(record, kind, parentId);
    if (id !== undefined) {
      const key = `${kind}:${id}`;
      if (!seenIds.has(key)) {
        seenIds.add(key);
        const label = labelOf(record);
        const detail = detailOf(record);
        const fields = fieldsOf(record);
        const links = linksOf(record, id);
        const carriers = carriersOf(record, id);
        const nested = nestedOf(record, kind, id);
        out.push({
          kind,
          id,
          ...(label === undefined ? {} : { label }),
          ...(detail === undefined ? {} : { detail }),
          ...(fields === undefined ? {} : { fields }),
          ...(links === undefined ? {} : { links }),
          ...(carriers === undefined ? {} : { carriers }),
          ...(nested === undefined ? {} : { nested }),
        });
      }
    }
    for (const [key, entry] of Object.entries(record)) {
      if (SKIP_KEYS.has(key)) continue;
      if (entry === null || entry === undefined) continue;
      if (typeof entry !== 'object') continue;
      walk(entry, childKind(key, kind), depth + 1, id);
    }
  };

  walk(state, 'farm', 0);
  // Non-crop asset policies are stored as encoded strings in the applications
  // seam, which the object walker cannot see; decode them with the engine's own
  // authority so each policy is one record instead of an invisible count.
  for (const policy of listNonCropPolicies(
    state.programsState?.applications ?? [],
  )) {
    if (out.length >= MAX_RECORDS) break;
    const key = `nonCropPolicy:${policy.policyId}`;
    if (seenIds.has(key)) continue;
    seenIds.add(key);
    out.push({
      kind: 'nonCropPolicy',
      id: policy.policyId,
      label: policy.policyId,
      fields: {
        sumInsuredCents: policy.sumInsuredCents,
        rate: policy.rate,
        renewalDay: policy.renewalDay,
        deductibleCents: policy.deductibleCents,
        carriedCents: policy.carriedCents,
        requiredCents: policy.requiredCents,
      },
    });
  }
  // Land-auction lots carry their close date as a crop-year stamp; the desk
  // reads a countdown. Derive it once here from the same clock the engine
  // settles with, so the lot row can show days-to-close instead of not reported.
  const auctionLotFields = new Map<
    string,
    Record<string, string | number | boolean>
  >();
  const neighbourBidInputs = (state.neighbours ?? []).map((neighbour) => ({
    id: neighbour.id,
    standing: neighbour.standing,
    distanceKm: neighbour.distanceKm,
    kind: neighbour.kind,
  }));
  const commodityCycle = commodityCycleIndex(state.market);
  for (const lot of state.landAuctions?.lots ?? []) {
    const closesAbsolute = lot.closesYearIndex * 365 + lot.closesDay;
    const opensAbsolute = lot.opensYearIndex * 365 + lot.opensDay;
    const nowAbsolute = state.clock.yearIndex * 365 + state.clock.day;
    const definition = observationCatalogBundle()?.landAuctions?.auctions.find(
      (candidate) => candidate.id === lot.id,
    );
    const isRent = lot.kind === 'rent' || lot.kind === 'renewal';
    const acres = Math.max(1, lot.acres);
    const reserveTotalCents =
      lot.reservePriceCents ??
      definition?.reserve_price_cents ??
      lot.openingBidCents;
    const reservePerAcre = isRent
      ? (lot.rentCentsPerAcre ??
        definition?.rent_cents_per_acre ??
        (lot.reservePriceCents === undefined
          ? undefined
          : Math.round(lot.reservePriceCents / acres)))
      : Math.round(reserveTotalCents / acres);
    const previewReserve = isRent ? reservePerAcre : reserveTotalCents;
    const incrementPct = definition?.neighbour_bid_increment_pct;
    const bids =
      previewReserve === undefined ||
      previewReserve <= 0 ||
      neighbourBidInputs.length === 0
        ? []
        : neighbourAuctionBids({
            reserveCentsPerAcre: previewReserve,
            commodityCycleIndex: commodityCycle,
            neighbours: neighbourBidInputs,
            ...(incrementPct === undefined
              ? {}
              : { neighbourBidIncrementPct: incrementPct }),
          });
    const topBid = bids[0];
    const topBidPerAcre =
      topBid === undefined
        ? undefined
        : isRent
          ? topBid.bidCentsPerAcre
          : Math.round(topBid.bidCentsPerAcre / acres);
    const winAtPerAcre = isRent
      ? Math.max(reservePerAcre ?? 0, topBid?.bidCentsPerAcre ?? 0)
      : Math.ceil(
          Math.max(reserveTotalCents, topBid?.bidCentsPerAcre ?? 0) / acres,
        );
    const windowStatus =
      nowAbsolute < opensAbsolute
        ? 'upcoming'
        : nowAbsolute > closesAbsolute
          ? 'closed'
          : 'open';
    auctionLotFields.set(lot.id, {
      daysUntilOpen: Math.max(0, opensAbsolute - nowAbsolute),
      daysUntilClose: closesAbsolute - nowAbsolute,
      isOpen: lot.status === 'open' && windowStatus === 'open',
      windowStatus,
      windowCode:
        nowAbsolute < opensAbsolute
          ? 'AUCTION_NOT_OPEN'
          : nowAbsolute > closesAbsolute
            ? 'AUCTION_CLOSED'
            : 'OK',
      opensYearIndex: lot.opensYearIndex,
      opensDay: lot.opensDay,
      closesYearIndex: lot.closesYearIndex,
      closesDay: lot.closesDay,
      ...(reservePerAcre === undefined
        ? {}
        : { reserveCentsPerAcre: reservePerAcre }),
      ...(incrementPct === undefined
        ? {}
        : { neighbourBidIncrementPct: incrementPct }),
      ...(topBidPerAcre === undefined
        ? {}
        : {
            topNeighbourBidCentsPerAcre: topBidPerAcre,
            neighbourBidCount: bids.length,
          }),
      ...(winAtPerAcre > 0 ? { winAtCentsPerAcre: winAtPerAcre } : {}),
    });
  }
  const enriched =
    auctionLotFields.size === 0
      ? out
      : out.map((record) => {
          const extra = auctionLotFields.get(record.id);
          if (extra === undefined) return record;
          return {
            ...record,
            fields: { ...(record.fields ?? {}), ...extra },
          };
        });
  return enriched.sort((left, right) =>
    left.kind === right.kind
      ? left.id.localeCompare(right.id)
      : left.kind.localeCompare(right.kind),
  );
}
