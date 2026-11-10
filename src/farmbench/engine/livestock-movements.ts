/** Premises identity, movement records and movement paperwork for herds. */
import type { HerdMovementRecordState, HerdState } from './state/types.ts';

type MovementKind = HerdMovementRecordState['kind'];

export interface MovementInput {
  readonly kind: MovementKind;
  readonly head: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly counterpartyId?: string;
  readonly premisesId?: string;
  readonly certificateId?: string;
  readonly note?: string;
  readonly id?: string;
}

function nextMovementId(herd: HerdState): string {
  const used = new Set((herd.movements ?? []).map((row) => row.id));
  let index = (herd.movements?.length ?? 0) + 1;
  let candidate = `MV-${herd.id}-${index}`;
  while (used.has(candidate)) {
    index += 1;
    candidate = `MV-${herd.id}-${index}`;
  }
  return candidate;
}

export function appendHerdMovement(
  herd: HerdState,
  input: MovementInput,
): HerdState {
  if (!Number.isSafeInteger(input.head) || input.head < 0) {
    throw new RangeError('movement head must be a non-negative integer');
  }
  if (
    !Number.isSafeInteger(input.yearIndex) ||
    input.yearIndex < 0 ||
    !Number.isSafeInteger(input.day) ||
    input.day < 1 ||
    input.day > 365
  ) {
    throw new RangeError('movement date is invalid');
  }
  const record: HerdMovementRecordState = {
    id: input.id ?? nextMovementId(herd),
    kind: input.kind,
    head: input.head,
    yearIndex: input.yearIndex,
    day: input.day,
    ...(input.counterpartyId === undefined
      ? {}
      : { counterpartyId: input.counterpartyId }),
    ...(input.premisesId === undefined ? {} : { premisesId: input.premisesId }),
    ...(input.certificateId === undefined
      ? {}
      : { certificateId: input.certificateId }),
    ...(input.note === undefined ? {} : { note: input.note }),
  };
  return {
    ...herd,
    movements: [...(herd.movements ?? []), record].slice(-64),
  };
}

export function defaultPremisesId(herd: HerdState): string {
  return herd.premisesId ?? `PREM-${herd.id}`;
}

export function withHerdPremises(
  herd: HerdState,
  premisesId: string,
): HerdState {
  const trimmed = premisesId.trim();
  if (trimmed.length === 0) {
    throw new RangeError('premises id must not be empty');
  }
  return { ...herd, premisesId: trimmed };
}

export interface MovementPermitInput {
  readonly head: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly toPremisesId?: string;
  readonly counterpartyId?: string;
  readonly certificateId?: string;
  readonly note?: string;
}

export interface MovementPermitResult {
  readonly herd: HerdState;
  readonly allowed: boolean;
  readonly certificateId: string | null;
  readonly reason: string | null;
  readonly standstill: boolean;
}

export function issueMovementCertificate(
  herd: HerdState,
  input: MovementPermitInput,
): MovementPermitResult {
  const standstill = herd.disease?.quarantined === true;
  if (standstill) {
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: `standstill active for ${herd.disease?.pathogen ?? 'disease'}`,
      standstill: true,
    };
  }
  if (!Number.isSafeInteger(input.head) || input.head <= 0) {
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: 'movement head must be a positive integer',
      standstill: false,
    };
  }
  if (input.head > herd.head) {
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: 'movement exceeds herd head',
      standstill: false,
    };
  }
  const certificateId =
    input.certificateId ??
    `MOV-${input.yearIndex}-${input.day}-${herd.id}-${(herd.movements?.length ?? 0) + 1}`;
  const next = appendHerdMovement(
    { ...herd, premisesId: defaultPremisesId(herd) },
    {
      kind: 'transfer',
      head: input.head,
      yearIndex: input.yearIndex,
      day: input.day,
      certificateId,
      premisesId: input.toPremisesId ?? defaultPremisesId(herd),
      ...(input.counterpartyId === undefined
        ? {}
        : { counterpartyId: input.counterpartyId }),
      ...(input.note === undefined ? {} : { note: input.note }),
    },
  );
  return {
    herd: next,
    allowed: true,
    certificateId,
    reason: null,
    standstill: false,
  };
}

export function movementReport(herd: HerdState): {
  readonly herdId: string;
  readonly premisesId: string;
  readonly standstill: boolean;
  readonly movements: readonly HerdMovementRecordState[];
  readonly certificates: readonly string[];
} {
  return {
    herdId: herd.id,
    premisesId: defaultPremisesId(herd),
    standstill: herd.disease?.quarantined === true,
    movements: herd.movements ?? [],
    certificates: (herd.movements ?? [])
      .map((row) => row.certificateId)
      .filter((id): id is string => id !== undefined),
  };
}
