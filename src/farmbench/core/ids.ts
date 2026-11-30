// @lat: [[core-primitives#Core primitives#Identifiers]]
/** Creates, parses, and brands the stable run-local identifiers used by farm state. */
export const ID_PREFIXES = {
  field: 'F',
  machine: 'M',
  implement: 'I',
  worker: 'W',
  herd: 'H',
  lot: 'L',
  bin: 'B',
  parcel: 'P',
  contract: 'C',
  workOrder: 'WO',
  policy: 'POL',
  document: 'DOC',
} as const;

declare const farmBenchIdBrand: unique symbol;

/** Branded run-local identifier string tagged with its entity kind. */
export type BrandedId<K extends keyof typeof ID_PREFIXES> = string & {
  readonly [farmBenchIdBrand]: K;
};

/** Branded run-local identifier for a field (prefix `F`). */
export type FieldId = BrandedId<'field'>;
/** Branded run-local identifier for a machine (prefix `M`). */
export type MachineId = BrandedId<'machine'>;
/** Branded run-local identifier for an implement (prefix `I`). */
export type ImplementId = BrandedId<'implement'>;
/** Branded run-local identifier for a worker (prefix `W`). */
export type WorkerId = BrandedId<'worker'>;
/** Branded run-local identifier for a livestock herd (prefix `H`). */
export type HerdId = BrandedId<'herd'>;
/** Branded run-local identifier for an inventory lot (prefix `L`). */
export type LotId = BrandedId<'lot'>;
/** Branded run-local identifier for a storage bin (prefix `B`). */
export type BinId = BrandedId<'bin'>;
/** Branded run-local identifier for a land parcel (prefix `P`). */
export type ParcelId = BrandedId<'parcel'>;
/** Branded run-local identifier for a contract (prefix `C`). */
export type ContractId = BrandedId<'contract'>;
/** Branded run-local identifier for a work order (prefix `WO`). */
export type WorkOrderId = BrandedId<'workOrder'>;
/** Branded run-local identifier for a policy (prefix `POL`). */
export type PolicyId = BrandedId<'policy'>;
/** Branded run-local identifier for a document (prefix `DOC`). */
export type DocumentId = BrandedId<'document'>;

/** Union of entity kinds that can own a branded run-local identifier. */
export type IdKind = keyof typeof ID_PREFIXES;

/** Registry of branded identifier types keyed by entity kind. */
export interface FarmBenchIdTypes {
  readonly field: FieldId;
  readonly machine: MachineId;
  readonly implement: ImplementId;
  readonly worker: WorkerId;
  readonly herd: HerdId;
  readonly lot: LotId;
  readonly bin: BinId;
  readonly parcel: ParcelId;
  readonly contract: ContractId;
  readonly workOrder: WorkOrderId;
  readonly policy: PolicyId;
  readonly document: DocumentId;
}

/** Named id for variant used across ids. */
export type IdFor<K extends IdKind> = FarmBenchIdTypes[K];

/** Creates the canonical zero-padded ID for a stable, run-local sequence number. */
export function createId<K extends IdKind>(
  kind: K,
  sequence: number,
): IdFor<K> {
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError('ID sequence must be a positive safe integer');
  }
  return `${ID_PREFIXES[kind]}-${String(sequence).padStart(3, '0')}` as IdFor<K>;
}

/** Escapes a literal for interpolation into a RegExp source. */
function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Validates an external ID's kind and canonical format before branding it. */
export function parseId<K extends IdKind>(kind: K, value: string): IdFor<K> {
  const prefix = ID_PREFIXES[kind];
  const match = new RegExp(`^${escapeRegExp(prefix)}-(\\d{3,})$`).exec(value);
  if (match?.[1] === undefined) {
    throw new TypeError(`Expected a ${kind} ID in ${prefix}-### format`);
  }
  const sequence = Number(match[1]);
  if (
    !Number.isSafeInteger(sequence) ||
    sequence < 1 ||
    createId(kind, sequence) !== value
  ) {
    throw new TypeError(`ID is not in canonical ${kind} format`);
  }
  return value as IdFor<K>;
}

/** Extracts a run-local sequence after verifying the ID's prefix and formatting. */
export function idSequence<K extends IdKind>(kind: K, value: string): number {
  const id = parseId(kind, value);
  return Number(id.slice(ID_PREFIXES[kind].length + 1));
}

/**
 * Returns the next sequence number for an entity kind from the ids already in
 * use. Unlike `length + 1`, this never reuses a sequence after an entity is
 * removed, so cull-and-rebuy cannot mint a duplicate id on the next tick.
 */
export function nextSequenceNumber<K extends IdKind>(
  kind: K,
  taken: readonly { readonly id: string }[] | readonly string[],
): number {
  const prefix = `${ID_PREFIXES[kind]}-`;
  let highest = 0;
  for (const entry of taken) {
    const value = typeof entry === 'string' ? entry : entry.id;
    if (!value.startsWith(prefix)) continue;
    const sequence = Number(value.slice(prefix.length));
    if (Number.isSafeInteger(sequence) && sequence > highest)
      highest = sequence;
  }
  return highest + 1;
}

/** Returns an id that is unique against a list of already-issued entities. */
export function uniqueId(
  base: string,
  taken: readonly { readonly id: string }[],
): string {
  const used = new Set(taken.map((entity) => entity.id));
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

/**
 * Canonical run-local id seam for one baled forage row. Purpose: the provenance
 * record and its inventory row share a single derivation, so their one-to-one
 * mapping can be asserted without a second allocator. Owner: core ids; Sync:
 * the `L-FORAGE-*` / `FORAGE-L-FORAGE-*` strings are preserved verbatim so
 * published run hashes stay stable; only the derivation is centralized here.
 */
export function canonicalForageInventoryLotId(
  yearIndex: number,
  day: number,
  sequence: number,
): LotId {
  if (
    !Number.isSafeInteger(yearIndex) ||
    yearIndex < 0 ||
    !Number.isSafeInteger(day) ||
    day < 1 ||
    !Number.isSafeInteger(sequence) ||
    sequence < 0
  ) {
    throw new RangeError('forage lot id coordinates must be non-negative');
  }
  return `L-FORAGE-${yearIndex}-${day}-${sequence}` as LotId;
}

/** Canonical provenance id derived from the inventory row it accompanies. */
export function canonicalForageLotId(inventoryLotId: string): string {
  if (inventoryLotId.length === 0) {
    throw new RangeError('forage inventory lot id must not be empty');
  }
  return `FORAGE-${inventoryLotId}`;
}

/**
 * Stable-id convention for notices: a notice id is derived only from its event
 * key, never from the current notice list, tick order or a suffix counter.
 * Purpose: re-emitting the same event key resolves the same id, so a caller
 * that dedupes notices by id keeps exactly one and a replay cannot mint a
 * suffixed twin. Owner: core ids; Sync: the event key is used verbatim.
 */
export function stableNoticeId(eventKey: string): string {
  if (eventKey.length === 0) {
    throw new RangeError('notice event key must not be empty');
  }
  return eventKey;
}

/**
 * Allocates a notice id unique against the current list, suffixing on collision.
 * Purpose: distinct notices in one tick must never share an id. Re-emission of
 * an identical event key uses `stableNoticeId` at the validity boundary instead.
 * Owner: core ids; Sync: call sites keep `(base, notices)` semantics.
 */
export function uniqueNoticeId(
  base: string,
  notices: readonly { readonly id: string }[],
): string {
  return uniqueId(base, notices);
}

/** Allocates a canonical `PREFIX-###` id above the highest sequence in use. */
export function uniquePrefixedId(
  prefix: string,
  taken: readonly { readonly id: string }[],
): string {
  const head = `${prefix}-`;
  let highest = 0;
  for (const entry of taken) {
    if (!entry.id.startsWith(head)) continue;
    const suffix = entry.id.slice(head.length);
    if (!/^\d+$/.test(suffix)) continue;
    const value = Number(suffix);
    if (Number.isSafeInteger(value) && value > highest) highest = value;
  }
  return `${prefix}-${String(highest + 1).padStart(3, '0')}`;
}

/**
 * Next sequence above both a persisted high-water mark and every numeric
 * suffix already used for a prefix. Pruning a record cannot recycle its id.
 */
export function nextSequenceAfter(
  prefix: string,
  taken: readonly { readonly id: string }[],
  highWater = 0,
): number {
  const head = `${prefix}-`;
  let highest =
    Number.isSafeInteger(highWater) && highWater > 0 ? highWater : 0;
  for (const entry of taken) {
    if (!entry.id.startsWith(head)) continue;
    const suffix = /^(\d+)/.exec(entry.id.slice(head.length))?.[1];
    if (suffix === undefined) continue;
    const value = Number(suffix);
    if (Number.isSafeInteger(value) && value > highest) highest = value;
  }
  return highest + 1;
}

/** Canonical unique id for a delegation record. */
export function uniqueDelegationId(
  taken: readonly { readonly id: string }[],
): string {
  return uniquePrefixedId('DELEG', taken);
}

/** Canonical unique id for a planned hive move. */
export function uniqueHiveMoveId(
  taken: readonly { readonly id: string }[],
): string {
  return uniquePrefixedId('HIVE', taken);
}

/** Canonical unique id for a beneficial-release record. */
export function uniqueBeneficialReleaseId(
  taken: readonly { readonly id: string }[],
): string {
  return uniquePrefixedId('BEN', taken);
}

/** Canonical unique id for an embryo-transfer record. */
export function uniqueEmbryoTransferId(
  taken: readonly { readonly id: string }[],
): string {
  return uniquePrefixedId('ET', taken);
}
