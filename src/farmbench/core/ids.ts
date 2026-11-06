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

export type BrandedId<K extends keyof typeof ID_PREFIXES> = string & {
  readonly [farmBenchIdBrand]: K;
};

export type FieldId = BrandedId<'field'>;
export type MachineId = BrandedId<'machine'>;
export type ImplementId = BrandedId<'implement'>;
export type WorkerId = BrandedId<'worker'>;
export type HerdId = BrandedId<'herd'>;
export type LotId = BrandedId<'lot'>;
export type BinId = BrandedId<'bin'>;
export type ParcelId = BrandedId<'parcel'>;
export type ContractId = BrandedId<'contract'>;
export type WorkOrderId = BrandedId<'workOrder'>;
export type PolicyId = BrandedId<'policy'>;
export type DocumentId = BrandedId<'document'>;

export type IdKind = keyof typeof ID_PREFIXES;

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

/** Validates an external ID's kind and canonical format before branding it. */
export function parseId<K extends IdKind>(kind: K, value: string): IdFor<K> {
  const prefix = ID_PREFIXES[kind];
  const match = new RegExp(`^${prefix}-(\\d{3,})$`).exec(value);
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
