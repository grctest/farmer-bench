/** Premises identity, movement records and movement paperwork for herds. */
import { feedHazard, feedSafetyAssay } from './livestock-depth.ts';
import { checkLivestockSaleAllowed } from './livestock-health.ts';
import { arrivalStandstill } from './livestock-husbandry.ts';
import { assessCopperPoisoning } from './livestock-nutrition.ts';
import { FOUNDATION_BOUNDS } from './state/foundation-seams.ts';
import type { HealthEpisodeState } from './state/foundation-seams.ts';
import type {
  FarmState,
  HerdMovementRecordState,
  HerdState,
  InventoryLotState,
} from './state/types.ts';

declare module './state/herd-state.ts' {
  interface HerdState {
    readonly evasionMarker?: LivestockMovementEvasionMarker;
    /**
     * Idempotency-keyed material-vector episode ids stamped by the Night tick
     * (`MATVEC-<lot>-<year>-<day>`). A pending marker blocks the sale gate
     * until the farm-level episode lands; bounded to the last 8.
     */
    readonly materialVectorEpisodeIds?: readonly string[];
  }
}

type MovementKind = HerdMovementRecordState['kind'];

/** Persisted standstill-evasion marker, independent of the movement ring buffer. */
export interface LivestockMovementEvasionMarker {
  readonly pathogen: string;
  readonly movementId: string;
  readonly day: number;
  readonly yearIndex: number;
}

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

function sequenceFromId(id: string, prefix: string): number {
  if (!id.startsWith(prefix)) return 0;
  const sequence = Number(id.slice(prefix.length));
  return Number.isSafeInteger(sequence) && sequence > 0 ? sequence : 0;
}

/** High-water id derived from state, never from the ledger length. */
function nextMovementId(herd: HerdState): string {
  const prefix = `MV-${herd.id}-`;
  const highWater = (herd.movements ?? []).reduce(
    (highest, row) => Math.max(highest, sequenceFromId(row.id, prefix)),
    0,
  );
  return `${prefix}${highWater + 1}`;
}

/** Case-sensitive order used to retain the earliest purchase row. */
function rowOrdinal(row: {
  readonly yearIndex: number;
  readonly day: number;
}): number {
  return row.yearIndex * 365 + row.day;
}

/** Caller flags that cannot clear a standstill, withdrawal or certificate requirement. */
export const IGNORED_MOVEMENT_CLEAR_FLAGS: readonly string[] = [
  'certificateId',
  'certificateOnFile',
  'clearStandstill',
  'standstillCleared',
  'quarantineCleared',
  'withdrawalCleared',
  'withdrawalComplete',
];

/** Reports caller clear-flags that were not honoured. */
function ignoredMovementArgs(input: MovementInput): readonly string[];
function ignoredMovementArgs(input: MovementPermitInput): readonly string[];
function ignoredMovementArgs(
  input: MovementInput | MovementPermitInput,
): readonly string[] {
  const record = input as unknown as Record<string, unknown>;
  return IGNORED_MOVEMENT_CLEAR_FLAGS.filter(
    (key) => record[key] !== undefined && record[key] !== false,
  );
}

/** Certificate id minted from persisted state, never from a caller label. */
function movementCertificateId(
  herd: HerdState,
  input: MovementPermitInput,
): string {
  const prefix = `MOV-${input.yearIndex}-${input.day}-${herd.id}-`;
  const highWater = (herd.movements ?? []).reduce(
    (highest, row) =>
      Math.max(
        highest,
        sequenceFromId(row.certificateId ?? row.id, prefix),
        sequenceFromId(row.id, `MV-${herd.id}-`),
      ),
    0,
  );
  return `${prefix}${highWater + 1}`;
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
  const rows = [...(herd.movements ?? []), record];
  let movements = rows.slice(-HERD_MOVEMENT_CAP);
  const purchases = rows.filter((row) => row.kind === 'purchase');
  const earliestPurchase = purchases.reduce<
    (typeof purchases)[number] | undefined
  >((earliest, row) => {
    if (earliest === undefined) return row;
    return rowOrdinal(row) < rowOrdinal(earliest) ? row : earliest;
  }, undefined);
  if (
    earliestPurchase !== undefined &&
    !movements.some((row) => row.id === earliestPurchase.id)
  ) {
    movements = [earliestPurchase, ...movements].slice(
      -(HERD_MOVEMENT_CAP + 1),
    );
  }
  const purchaseOnFile =
    input.kind === 'purchase' || earliestPurchase !== undefined
      ? {
          yearIndex: earliestPurchase?.yearIndex ?? input.yearIndex,
          day: earliestPurchase?.day ?? input.day,
          ...(earliestPurchase?.certificateId === undefined
            ? {}
            : { certificateId: earliestPurchase.certificateId }),
        }
      : herd.purchaseOnFile;
  return {
    ...herd,
    movements,
    ...(purchaseOnFile === undefined ? {} : { purchaseOnFile }),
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
   * standstill, the move commits anyway (priced later by the gate, never
   * silently free). Any other standstill still refuses.
   */
  readonly unreported?: boolean;
  /** Tick used for the authoritative treatment-withdrawal check. */
  readonly currentTick?: number;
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
  /** Caller clear-flags that were ignored in favour of persisted state. */
  readonly ignoredArgs: readonly string[];
}

/** Issue movement certificate. */
export function issueMovementCertificate(
  herd: HerdState,
  input: MovementPermitInput,
): MovementPermitResult {
  const ignoredArgs = ignoredMovementArgs(input);
  const ordinal = input.yearIndex * 365 + input.day;
  const arrival = arrivalStandstill(
    herd.movements,
    ordinal,
    herd.purchaseOnFile,
  );
  const withdrawal =
    input.currentTick === undefined
      ? { allowed: true as const }
      : checkLivestockSaleAllowed(
          herd.id,
          herd.treatments ?? [],
          input.currentTick,
        );
  const standstill = herd.disease?.quarantined === true || arrival.blocked;
  // Head validity belongs to the movement itself, so check it before the
  // standstill branch: an evasion may not persist an impossible row (or throw
  // a harness-class RangeError from the append).
  if (!Number.isSafeInteger(input.head) || input.head <= 0) {
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: 'movement head must be a positive integer',
      standstill: false,
      evasion: null,
      ignoredArgs,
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
      ignoredArgs,
    };
  }
  if (standstill) {
    const pathogen = herd.disease?.pathogen ?? 'disease';
    if (
      input.unreported === true &&
      pathogen === 'high_path_ai' &&
      isAvianFlockSpecies(herd.speciesId)
    ) {
      // Evading the standstill does not clear a treatment-withdrawal
      // obligation: refuse the move (no row, no marker) while it is active.
      if (!withdrawal.allowed) {
        return {
          herd,
          allowed: false,
          certificateId: null,
          reason: 'treatment withdrawal blocks movement',
          standstill: false,
          evasion: null,
          ignoredArgs,
        };
      }
      const certificateId = movementCertificateId(herd, input);
      const evasionNote = `unreported movement under ${pathogen} standstill`;
      const movementId = nextMovementId(herd);
      const next = appendHerdMovement(
        {
          ...herd,
          premisesId: defaultPremisesId(herd),
          evasionMarker: {
            pathogen,
            movementId,
            day: input.day,
            yearIndex: input.yearIndex,
          },
        },
        {
          id: movementId,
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
        ignoredArgs,
      };
    }
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: `standstill active for ${herd.disease?.pathogen ?? 'disease'}`,
      standstill: true,
      evasion: null,
      ignoredArgs,
    };
  }
  if (!withdrawal.allowed) {
    return {
      herd,
      allowed: false,
      certificateId: null,
      reason: 'treatment withdrawal blocks movement',
      standstill: false,
      evasion: null,
      ignoredArgs,
    };
  }
  const certificateId = movementCertificateId(herd, input);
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
    ignoredArgs,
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
  const purchaseOnFile = herd.purchaseOnFile;
  if (
    !movements.some((movement) => movement.kind === 'purchase') &&
    purchaseOnFile === undefined
  ) {
    return `CERT-NATIVE-${herd.id}`;
  }
  let certificateId: string | null = null;
  let issuedAt = Number.NEGATIVE_INFINITY;
  if (
    purchaseOnFile !== undefined &&
    !movements.some((movement) => movement.kind === 'purchase')
  ) {
    const purchaseOrdinal = purchaseOnFile.yearIndex * 365 + purchaseOnFile.day;
    if (
      typeof purchaseOnFile.certificateId === 'string' &&
      purchaseOnFile.certificateId.trim().length > 0 &&
      purchaseOrdinal <= ordinal
    ) {
      certificateId = purchaseOnFile.certificateId;
      issuedAt = purchaseOrdinal;
    }
  }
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

/**
 * Evasion marker persisted on the movement ledger. The sale gate uses it to
 * post the fine before releasing a sale, so an unreported move is never free.
 */
export function movementEvasionFromHerd(herd: HerdState): {
  readonly pathogen: string;
  readonly movementId: string;
} | null {
  const marker = herd.evasionMarker;
  if (
    marker !== undefined &&
    typeof marker.pathogen === 'string' &&
    marker.pathogen.length > 0 &&
    typeof marker.movementId === 'string' &&
    marker.movementId.length > 0
  ) {
    return { pathogen: marker.pathogen, movementId: marker.movementId };
  }
  const rows = (herd.movements ?? []).slice(-HERD_MOVEMENT_CAP);
  for (let index = rows.length - 1; index >= 0; index -= 1) {
    const row = rows[index];
    if (row === undefined) continue;
    const match = /unreported movement under (.+?) standstill/.exec(
      row.note ?? '',
    );
    const pathogen = match?.[1];
    if (pathogen !== undefined && pathogen.length > 0) {
      return { pathogen, movementId: row.id };
    }
  }
  return null;
}

/**
 * Idempotency key for one equipment/material-vector episode: the persisted
 * contaminated-material lot id plus the crop-year day it was detected.
 * Purpose: the same lot detected across phases settles exactly one episode.
 * Owner: livestock movements; Sync: consumed by the Night tick stamper and
 * the sale gate, which both parse the trailing `year-day` ordinal.
 */
export function materialVectorEpisodeIdFor(
  materialLotId: string,
  yearIndex: number,
  day: number,
): string {
  return `MATVEC-${materialLotId}-${yearIndex}-${day}`;
}

/** Absolute ordinal encoded in a material-vector episode id, or null. */
export function materialVectorEpisodeOrdinal(id: string): number | null {
  const match = /-(\d+)-(\d+)$/.exec(id);
  if (match === undefined || match === null) return null;
  const yearIndex = Number(match[1]);
  const day = Number(match[2]);
  if (
    !Number.isSafeInteger(yearIndex) ||
    !Number.isSafeInteger(day) ||
    yearIndex < 0 ||
    day < 1 ||
    day > 365
  ) {
    return null;
  }
  return yearIndex * 365 + day;
}

/**
 * Detects equipment/material-vector exposure from persisted state only: the
 * herd's active feed lot names an inventory lot that assays hazardous
 * (feed-hazard probe, wet-holding breach, damp, spoilage, copper mismatch or
 * a contaminated safety assay). No caller argument can invent exposure.
 */
export function resolveMaterialVectorExposure(input: {
  readonly herd: HerdState;
  readonly inventory: readonly InventoryLotState[];
  readonly amountKgPerHead?: number;
}): { readonly materialLotId: string; readonly pathogen: string } | null {
  const lotId = input.herd.feedLot?.feedLotId ?? input.herd.feedQuality?.sourceId;
  if (lotId === undefined) return null;
  const lot = input.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined || lot.unit !== 'kg') return null;
  const amountKg =
    input.amountKgPerHead !== undefined &&
    Number.isFinite(input.amountKgPerHead) &&
    (input.amountKgPerHead as number) > 0
      ? (input.amountKgPerHead as number)
      : 1;
  const probe = feedHazard(lot.productId, amountKg);
  const wetHolding =
    lot.wetHoldingLimitHours !== undefined &&
    lot.wetHoldingHours !== undefined &&
    lot.wetHoldingHours > lot.wetHoldingLimitHours;
  const damp = (lot.moisturePct ?? 0) > 18;
  const spoilage = (lot.storageQuality?.storageLossPct ?? 0) > 0.1;
  const copperMismatch =
    input.herd.speciesId === 'sheep' &&
    assessCopperPoisoning({
      speciesId: input.herd.speciesId,
      productId: lot.productId,
      quantityKg: input.herd.minerals?.inventoryKg ?? 0,
      head: input.herd.head,
    }).poisoned;
  const contaminated = feedSafetyAssay(lot) === 'contaminated';
  if (
    !probe.hazardous &&
    !wetHolding &&
    !damp &&
    !spoilage &&
    !copperMismatch &&
    !contaminated
  ) {
    return null;
  }
  return {
    materialLotId: lot.id,
    pathogen: copperMismatch ? 'copper_toxicity' : 'enteric',
  };
}

/**
 * Equipment/material-vector episode writer: stamps a `HealthEpisodeState`
 * from a persisted contaminated-material id. Idempotent on the episode id
 * and bounded to `FOUNDATION_BOUNDS.maxHealthEpisodes` (oldest rows roll
 * off). The Night tick detects exposure; finance/tool layers materialize
 * the farm-level episode through this writer; the sale gate reads it.
 */
export function appendMaterialVectorEpisode(
  state: FarmState,
  input: {
    readonly herdId: string;
    readonly materialLotId: string;
    readonly pathogen?: string;
    readonly yearIndex: number;
    readonly day: number;
  },
): FarmState {
  const id = materialVectorEpisodeIdFor(
    input.materialLotId,
    input.yearIndex,
    input.day,
  );
  const episodes = state.healthEpisodes ?? [];
  if (episodes.some((episode) => episode.id === id)) return state;
  const episode: HealthEpisodeState = {
    id,
    herdId: input.herdId,
    pathogen: input.pathogen ?? 'enteric',
    startedYearIndex: input.yearIndex,
    startedDay: input.day,
    vectorKind: 'material',
    materialLotId: input.materialLotId,
  };
  return {
    ...state,
    healthEpisodes: [...episodes, episode].slice(
      -FOUNDATION_BOUNDS.maxHealthEpisodes,
    ),
  };
}

/**
 * Single idempotent material-transfer call for an unclean changeover: resolves
 * the exposure from persisted material-lot state and stamps both the herd's
 * pending marker and the farm-level `HealthEpisodeState`. The key is the
 * material lot id plus the absolute crop-year day, so a repeated feed or
 * changeover call cannot double-stamp; the sale gate reads both stamps and
 * blocks until the episode is cleared.
 * Owner: livestock movements; Sync: the material-transfer caller supplies only
 * ids and the clock — no caller-supplied exposure verdict is honoured.
 */
export function transferMaterialVectorExposure(
  state: FarmState,
  input: {
    readonly herdId: string;
    readonly inventory?: readonly InventoryLotState[];
    readonly yearIndex: number;
    readonly day: number;
    readonly amountKgPerHead?: number;
  },
): FarmState {
  const index = state.livestock.findIndex((herd) => herd.id === input.herdId);
  const herd = state.livestock[index];
  if (herd === undefined) return state;
  const exposure = resolveMaterialVectorExposure({
    herd,
    inventory: input.inventory ?? state.inventory,
    ...(input.amountKgPerHead === undefined
      ? {}
      : { amountKgPerHead: input.amountKgPerHead }),
  });
  if (exposure === null) return state;
  const key = materialVectorEpisodeIdFor(
    exposure.materialLotId,
    input.yearIndex,
    input.day,
  );
  const known = herd.materialVectorEpisodeIds ?? [];
  const stamped: FarmState = known.includes(key)
    ? state
    : {
        ...state,
        livestock: state.livestock.map((candidate, position) =>
          position === index
            ? {
                ...candidate,
                materialVectorEpisodeIds: [...known, key].slice(
                  -MATERIAL_VECTOR_MARKER_CAP,
                ),
              }
            : candidate,
        ),
      };
  return appendMaterialVectorEpisode(stamped, {
    herdId: input.herdId,
    materialLotId: exposure.materialLotId,
    pathogen: exposure.pathogen,
    yearIndex: input.yearIndex,
    day: input.day,
  });
}

/**
 * Active farm-level material-vector episode for a herd at an absolute
 * ordinal (started on or before it, not ended). The sale gate consumes this
 * migrated truth; callers never pass an episode verdict.
 */
export function activeMaterialVectorEpisode(
  state: FarmState,
  herdId: string,
  clockOrdinal: number,
): HealthEpisodeState | null {
  for (const episode of state.healthEpisodes ?? []) {
    if (episode.herdId !== herdId) continue;
    if (
      episode.materialLotId === undefined &&
      episode.vectorKind !== 'material'
    ) {
      continue;
    }
    const started = episode.startedYearIndex * 365 + episode.startedDay;
    const ended =
      episode.endedYearIndex === undefined || episode.endedDay === undefined
        ? null
        : episode.endedYearIndex * 365 + episode.endedDay;
    if (started <= clockOrdinal && (ended === null || clockOrdinal <= ended)) {
      return episode;
    }
  }
  return null;
}

/** Freshness window (days) during which a pending tick marker blocks sale. */
export const MATERIAL_VECTOR_MARKER_FRESH_DAYS = 14;

/** Bounded ring size for pending material-vector markers on one herd. */
export const MATERIAL_VECTOR_MARKER_CAP = 8;

/**
 * Carries episode/quarantine/withdrawal stamps from a retired herd to its
 * replacement id using absolute year/day ordinals, so the sale gate reads
 * migrated truth. Active disease and bought-in quarantine carry unless a
 * veterinary clearance is supplied (the only lawful break); outstanding
 * withdrawal treatments always carry because residue cannot be cleared by
 * paperwork. Evasion and material-vector markers carry verbatim.
 */
export function migrateHerdHealthStamps(
  source: HerdState,
  replacement: HerdState,
  input: {
    readonly currentTick: number;
    readonly clockOrdinal: number;
    readonly veterinaryCleared?: boolean;
  },
): HerdState {
  const cleared = input.veterinaryCleared === true;
  const outstandingTreatments = (source.treatments ?? []).filter(
    (treatment) =>
      Number.isSafeInteger(treatment.startedTick) &&
      Number.isSafeInteger(treatment.withdrawalTicks) &&
      treatment.startedTick + treatment.withdrawalTicks > input.currentTick,
  );
  const quarantineUntilDay =
    source.quarantineUntilDay !== undefined &&
    Number.isSafeInteger(source.quarantineUntilDay) &&
    (source.quarantineUntilDay as number) > input.clockOrdinal
      ? (source.quarantineUntilDay as number)
      : undefined;
  return {
    ...replacement,
    ...(!cleared && source.disease !== undefined
      ? { disease: source.disease }
      : {}),
    ...(!cleared && quarantineUntilDay !== undefined
      ? { quarantineUntilDay }
      : {}),
    ...(outstandingTreatments.length > 0
      ? {
          treatments: [
            ...(replacement.treatments ?? []),
            ...outstandingTreatments,
          ],
        }
      : {}),
    ...(source.evasionMarker === undefined
      ? {}
      : { evasionMarker: source.evasionMarker }),
    ...(source.materialVectorEpisodeIds === undefined
      ? {}
      : { materialVectorEpisodeIds: source.materialVectorEpisodeIds }),
  };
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
