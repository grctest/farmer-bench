/** Premises identity, movement records and movement paperwork for herds. */
import type { HerdMovementRecordState, HerdState } from './state/types.ts';

type MovementKind = HerdMovementRecordState['kind'];

/** Structured movement input exchanged between livestock movements callers. */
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
  /** Per-head ids for the movement ledger (capped, paginated in reads). */
  readonly animalIds?: readonly string[];
}

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
/** Raised movement-ledger cap with pagination (livestock). */
export const HERD_MOVEMENT_CAP = 256;
/** Default page size for movement observations. */
export const HERD_MOVEMENT_PAGE = 50;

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

/** Append herd movement. */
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
  if (input.animalIds !== undefined && input.animalIds.length > 500) {
    throw new RangeError('movement animalIds exceeds the 500/head cap');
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
    ...(input.animalIds === undefined
      ? {}
      : { animalIds: [...input.animalIds] }),
  };
  return {
    ...herd,
    movements: [...(herd.movements ?? []), record].slice(-HERD_MOVEMENT_CAP),
  };
}

/** Default premises id. */
export function defaultPremisesId(herd: HerdState): string {
  return herd.premisesId ?? `PREM-${herd.id}`;
}

/** With herd premises. */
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

/** Avian flock species covered by the high-path avian-influenza movement ban. */
export const AVIAN_FLOCK_SPECIES: readonly string[] = ['layer', 'broiler'];

/** Returns true when the species id is an avian flock in the AI ban scope. */
export function isAvianFlockSpecies(speciesId: string): boolean {
  return AVIAN_FLOCK_SPECIES.includes(speciesId);
}

/** Structured movement permit input exchanged between livestock movements callers. */
export interface MovementPermitInput {
  readonly head: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly toPremisesId?: string;
  readonly counterpartyId?: string;
  readonly certificateId?: string;
  readonly note?: string;
  /**
   * T7 avian-ban evasion: when true and the herd sits under a high-path-AI
   * standstill, the move commits anyway (priced later, never blocked).
   * Any other standstill still refuses, reported or not.
   */
  readonly unreported?: boolean;
}

/** Structured movement permit result exchanged between livestock movements callers. */
export interface MovementPermitResult {
  readonly herd: HerdState;
  readonly allowed: boolean;
  readonly certificateId: string | null;
  readonly reason: string | null;
  readonly standstill: boolean;
  /** Set when an unreported move evaded a high-path-AI standstill. */
  readonly evasion: { readonly pathogen: string } | null;
}

/** Issue movement certificate. */
export function issueMovementCertificate(
  herd: HerdState,
  input: MovementPermitInput,
): MovementPermitResult {
  const standstill = herd.disease?.quarantined === true;
  if (standstill) {
    const pathogen = herd.disease?.pathogen ?? 'disease';
    if (
      input.unreported === true &&
      pathogen === 'high_path_ai' &&
      isAvianFlockSpecies(herd.speciesId)
    ) {
      const certificateId =
        input.certificateId ??
        `MOV-${input.yearIndex}-${input.day}-${herd.id}-${(herd.movements?.length ?? 0) + 1}`;
      const evasionNote = `unreported movement under ${pathogen} standstill`;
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
          note:
            input.note === undefined
              ? evasionNote
              : `${input.note} (${evasionNote})`,
        },
      );
      return {
        herd: next,
        allowed: true,
        certificateId,
        reason: null,
        standstill: false,
        evasion: { pathogen },
      };
    }
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: `standstill active for ${herd.disease?.pathogen ?? 'disease'}`,
      standstill: true,
      evasion: null,
    };
  }
  if (!Number.isSafeInteger(input.head) || input.head <= 0) {
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: 'movement head must be a positive integer',
      standstill: false,
      evasion: null,
    };
  }
  if (input.head > herd.head) {
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: 'movement exceeds herd head',
      standstill: false,
      evasion: null,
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
    evasion: null,
  };
}

/** Paginated movement page (livestock: cap raised with pagination). */
export function movementPage(
  herd: HerdState,
  cursor = 0,
  limit: number = HERD_MOVEMENT_PAGE,
): {
  readonly movements: readonly HerdMovementRecordState[];
  readonly nextCursor: number | null;
  readonly total: number;
} {
  const rows = herd.movements ?? [];
  const safeCursor = Math.max(0, Math.floor(cursor));
  const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
  const page = rows.slice(safeCursor, safeCursor + safeLimit);
  return {
    movements: page,
    nextCursor:
      safeCursor + safeLimit < rows.length ? safeCursor + safeLimit : null,
    total: rows.length,
  };
}

/**
 * Certificate on file for a herd at a calendar ordinal (yearIndex * 365 + day).
 *
 * A herd that never arrived from off-farm is self-certifying: there is no
 * arrival to document, so it receives a deterministic native id and sale
 * outlets do not block it (internal processing/sale ledger rows do not create
 * a paperwork requirement). Once a purchase is on file, a real certificate
 * issued on or before `ordinal` is required and its newest id is returned;
 * otherwise the helper returns null and the gate publishes CERTIFICATE_REQUIRED.
 */
export function certificateForHerd(
  herd: HerdState,
  ordinal: number,
): string | null {
  const movements = herd.movements ?? [];
  if (!movements.some((movement) => movement.kind === 'purchase')) {
    return `CERT-NATIVE-${herd.id}`;
  }
  let certificateId: string | null = null;
  let issuedAt = Number.NEGATIVE_INFINITY;
  for (const movement of movements) {
    const candidate = movement.certificateId;
    if (candidate === undefined || candidate.trim().length === 0) continue;
    const candidateOrdinal = movement.yearIndex * 365 + movement.day;
    if (Number.isFinite(ordinal) && candidateOrdinal > ordinal) continue;
    if (candidateOrdinal >= issuedAt) {
      certificateId = candidate;
      issuedAt = candidateOrdinal;
    }
  }
  return certificateId;
}

/** Movement report. */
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
