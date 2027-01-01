/**
 * Advanced reproduction: synchronisation with timed AI, and embryo transfer.
 *
 * These extend the existing AI `breed` action rather than duplicating it.
 * Pregnancy checks and natural service remain in their existing handlers.
 */
import {
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
  monthDayToOrdinal,
} from '../core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  BREEDING_WINDOWS,
  breedingReady,
  FEEDLOT_NOT_BREEDABLE,
} from './livestock-breeding.ts';
import {
  resolveCalvingGenetics,
  type SyncConceptionInput,
  syncProtocolConception,
} from './livestock-genetics.ts';
import { SEMEN_FEES_CENTS, type SemenSku } from './livestock-ration.ts';
import { conditionScoreFromHealth } from './livestock-reserves.ts';
import { FOUNDATION_BOUNDS } from './state/foundation-seams.ts';
import type {
  EmbryoTransferRecord,
  SyncProtocolRecord,
} from './state/herd-state.ts';
import type { FarmState, HerdState } from './state/types.ts';
import { weatherForRunDay } from './weather.ts';

// @lat: [[livestock-systems#Livestock systems#Advanced reproduction]]
/** Genetics reference stamped on an embryo-transfer pregnancy. */
export interface DonorGeneticsStamp {
  readonly herdId: string;
  readonly epds: Readonly<Record<string, number>>;
  readonly inbreedingPct: number;
}

declare module './state/herd-state.ts' {
  interface EmbryoTransferRecord {
    readonly donorGenetics?: DonorGeneticsStamp;
  }
  interface HerdState {
    /** Donor stamp carried by an embryo-transfer pregnancy; cleared at birth. */
    readonly embryoDonorGenetics?: DonorGeneticsStamp | undefined;
  }
}

/** Published synchronisation protocols with timed-AI intervals and efficacy. */
export const SYNC_PROTOCOLS = {
  ovsynch: {
    label: 'Ovsynch timed AI',
    daysToAi: 10,
    costCents: 32_000,
    eweCostCents: 7_000,
    efficacy: 1.05,
  },
  presynch: {
    label: 'Presynch timed AI',
    daysToAi: 14,
    costCents: 26_000,
    eweCostCents: 5_000,
    efficacy: 1.0,
  },
  co_synch: {
    label: 'Cosynch timed AI',
    daysToAi: 7,
    costCents: 38_000,
    eweCostCents: 9_000,
    efficacy: 1.1,
  },
} as const;

/** One canonical synchronisation protocol id. */
export type SyncProtocolId = keyof typeof SYNC_PROTOCOLS;

/** Advertised protocol spellings accepted at the tool boundary. */
const SYNC_PROTOCOL_ALIASES: Readonly<Record<string, SyncProtocolId>> = {
  cosynch: 'co_synch',
};

/** One accepted synchronisation protocol id, canonical or alias. */
export type SyncProtocolInputId = SyncProtocolId | 'cosynch';

/** Cost of one embryo transfer attempt on cattle (the published default). */
export const EMBRYO_TRANSFER_COST_CENTS = 30_000;

/** Species-calibrated embryo transfer fees so one live calf is economical. */
export const EMBRYO_TRANSFER_COST_CENTS_BY_SPECIES: Readonly<
  Record<'cow' | 'ewe', number>
> = {
  cow: 30_000,
  ewe: 6_000,
};

/** Base success share for an embryo transfer. */
export const EMBRYO_TRANSFER_SUCCESS = 0.5;

/** Resolves a protocol spelling to its canonical id, or null when unknown. */
export function normalizeSyncProtocolId(value: string): SyncProtocolId | null {
  if (Object.hasOwn(SYNC_PROTOCOLS, value)) return value as SyncProtocolId;
  return SYNC_PROTOCOL_ALIASES[value] ?? null;
}

/** True when a string names a published synchronisation protocol or alias. */
export function isSyncProtocolId(value: string): value is SyncProtocolInputId {
  return normalizeSyncProtocolId(value) !== null;
}

/** Species-calibrated fee for one synchronisation protocol. */
export function syncProtocolCostCents(
  protocolId: SyncProtocolId,
  species: 'cow' | 'ewe',
): number {
  const profile = SYNC_PROTOCOLS[protocolId];
  return species === 'ewe' ? profile.eweCostCents : profile.costCents;
}

/** Species-calibrated fee for one embryo transfer attempt. */
export function embryoTransferCostCents(species: 'cow' | 'ewe'): number {
  return EMBRYO_TRANSFER_COST_CENTS_BY_SPECIES[species];
}

/** One row of the agent-visible synchronisation protocol catalogue. */
export interface SyncProtocolCatalogueEntry {
  readonly protocolId: SyncProtocolId;
  readonly label: string;
  readonly daysToAi: number;
  readonly costCents: number;
  readonly eweCostCents: number;
  readonly efficacy: number;
  readonly aliases: readonly string[];
}

/** Publishes every protocol id, accepted alias, interval, fee and efficacy. */
export function syncProtocolCatalogue(): readonly SyncProtocolCatalogueEntry[] {
  return (Object.keys(SYNC_PROTOCOLS) as SyncProtocolId[]).map(
    (protocolId) => ({
      protocolId,
      ...SYNC_PROTOCOLS[protocolId],
      aliases: Object.entries(SYNC_PROTOCOL_ALIASES)
        .filter(([, canonical]) => canonical === protocolId)
        .map(([alias]) => alias),
    }),
  );
}

/** Result of an advanced reproduction action. */
export type ReproductionResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Record<string, unknown>;
    };

/** Machine-readable breeding readiness for status reads and rejections. */
export interface ReproductionReadiness {
  readonly herdId: string;
  readonly speciesId: string;
  readonly species: 'cow' | 'ewe' | null;
  readonly ready: boolean;
  readonly open: boolean;
  readonly breedingStatus: string;
  readonly daysBred: number;
  readonly ageDays: number;
  readonly minAgeDays: number | null;
  readonly conditionScore: number;
  readonly minConditionScore: number | null;
  readonly failed: 'species' | 'open' | 'age' | 'condition' | null;
  readonly reason: string;
  readonly enablingTool: string | null;
}

/** Derives the full readiness picture for one herd without mutating state. */
export function reproductionReadiness(herd: HerdState): ReproductionReadiness {
  const species = breedable(herd.speciesId);
  const window = species === null ? undefined : BREEDING_WINDOWS[species];
  const ageDays = Math.max(0, herd.daysSinceBirth ?? window?.minAgeDays ?? 0);
  const conditionScore = Math.max(
    1,
    Math.min(
      5,
      herd.conditionScore ??
        conditionScoreFromHealth(
          Math.max(0, Math.min(100, herd.healthPct ?? 100)),
        ),
    ),
  );
  const breedingStatus = herd.breeding?.status ?? 'open';
  const daysBred = Math.max(0, herd.breeding?.daysBred ?? 0);
  const shared = {
    herdId: herd.id,
    speciesId: herd.speciesId,
    species,
    open: breedingStatus === 'open',
    breedingStatus,
    daysBred,
    ageDays,
    minAgeDays: window?.minAgeDays ?? null,
    conditionScore,
    minConditionScore: window?.minConditionScore ?? null,
  };
  if (species === null || window === undefined) {
    return {
      ...shared,
      ready: false,
      failed: 'species',
      reason: `${herd.speciesId} is not a breedable species`,
      enablingTool: 'buy_livestock',
    };
  }
  if (breedingStatus !== 'open') {
    return {
      ...shared,
      ready: false,
      failed: 'open',
      reason: `breeding status is ${breedingStatus}; herd must be open`,
      enablingTool: null,
    };
  }
  if (ageDays < window.minAgeDays) {
    return {
      ...shared,
      ready: false,
      failed: 'age',
      reason: `age ${ageDays} days is below the ${window.minAgeDays}-day floor`,
      enablingTool: null,
    };
  }
  if (conditionScore < window.minConditionScore) {
    return {
      ...shared,
      ready: false,
      failed: 'condition',
      reason: `condition score ${conditionScore} is below the ${window.minConditionScore} floor; feed or treat the herd`,
      enablingTool: 'manage_livestock',
    };
  }
  const ready = breedingReady(
    {
      id: herd.id,
      ageDays,
      conditionScore,
      status: breedingStatus,
      daysBred,
    },
    species,
  );
  return {
    ...shared,
    ready,
    failed: ready ? null : 'condition',
    reason: ready
      ? 'ready to book timed AI or embryo transfer'
      : 'herd does not meet the breeding floor',
    enablingTool: ready ? 'schedule_sync_protocol' : null,
  };
}

/** Structured refusal payload shared by readiness rejections. */
function notReadyResult(
  herd: HerdState,
  readiness: ReproductionReadiness,
  role?: 'donor' | 'recipient',
): ReproductionResult {
  return {
    ok: false,
    code: 'BREEDING_NOT_READY',
    data: {
      herdId: herd.id,
      ...(role === undefined ? {} : { role }),
      reason: readiness.reason,
      failed: readiness.failed,
      ageDays: readiness.ageDays,
      conditionScore: readiness.conditionScore,
      required: {
        open: true,
        minAgeDays: readiness.minAgeDays,
        minConditionScore: readiness.minConditionScore,
      },
    },
  };
}

/** Species ids with a breeding window that can be synchronised. */
export function breedable(speciesId: string): 'cow' | 'ewe' | null {
  if (speciesId === 'dairy_cow' || speciesId === 'beef_cow_calf') {
    return 'cow';
  }
  if (speciesId === 'sheep') return 'ewe';
  return null;
}

/** Posts a service cost and returns the updated state. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
): FarmState {
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId: 'veterinary', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Schedules one timed-AI protocol on a breedable herd. */
export function scheduleSyncProtocol(
  state: FarmState,
  herdId: string,
  protocolId: SyncProtocolInputId,
  clock: SimClock,
  insemination?: SyncConceptionInput,
): ReproductionResult {
  const canonical = normalizeSyncProtocolId(protocolId);
  if (canonical === null) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const profile = SYNC_PROTOCOLS[canonical];
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  const species = breedable(herd.speciesId);
  if (species === null) {
    return {
      ok: false,
      code:
        herd.speciesId === 'feedlot' ? FEEDLOT_NOT_BREEDABLE : 'WRONG_SPECIES',
    };
  }
  const readiness = reproductionReadiness(herd);
  if (!readiness.ready) {
    return notReadyResult(herd, readiness, 'recipient');
  }
  const rawSku = insemination?.semenSku;
  if (
    rawSku !== undefined &&
    rawSku !== 'bargain' &&
    rawSku !== 'standard' &&
    rawSku !== 'premium'
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { semenSku: rawSku },
    };
  }
  const semenSku: SemenSku =
    rawSku === 'bargain' || rawSku === 'premium' ? rawSku : 'standard';
  const sireId =
    insemination?.sireId !== undefined && insemination.sireId.length > 0
      ? insemination.sireId
      : undefined;
  const nitrogenTankLevelPct =
    insemination?.nitrogenTankLevelPct === undefined ||
    !Number.isFinite(insemination.nitrogenTankLevelPct)
      ? undefined
      : Math.max(0, Math.min(100, insemination.nitrogenTankLevelPct));
  const protocols = herd.advancedReproduction?.protocols ?? [];
  if (protocols.some((entry) => !entry.completed)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  // The cap bounds retained history, not a herd's lifetime: when the ledger is
  // full, retire the oldest completed records so a new protocol can start.
  const retained =
    protocols.length < FOUNDATION_BOUNDS.maxSyncProtocols
      ? protocols
      : (() => {
          const excess =
            protocols.length - FOUNDATION_BOUNDS.maxSyncProtocols + 1;
          let dropped = 0;
          return protocols.filter((entry) => {
            if (entry.completed && dropped < excess) {
              dropped += 1;
              return false;
            }
            return true;
          });
        })();
  const protocolCostCents = syncProtocolCostCents(canonical, species);
  const totalCostCents = protocolCostCents + SEMEN_FEES_CENTS[semenSku];
  if (state.finance.cashCents < totalCostCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const nextIndex =
    protocols.reduce((max, entry) => {
      const suffix = Number(entry.id.slice(entry.id.lastIndexOf('-') + 1));
      return Number.isFinite(suffix) ? Math.max(max, suffix) : max;
    }, 0) + 1;
  const id = `SYNC-${herdId}-Y${clock.yearIndex}-${nextIndex}`;
  const startedDate = calendarDateFromRunDay(clock.day);
  const aiOrdinal =
    monthDayToOrdinal(startedDate.month, startedDate.day, clock.yearIndex) +
    profile.daysToAi;
  const aiYearIndex = Math.floor((aiOrdinal - 1) / DAYS_PER_CROP_YEAR);
  const record: SyncProtocolRecord = {
    id,
    protocolId: canonical,
    startedYearIndex: clock.yearIndex,
    startedDay: clock.day,
    aiYearIndex,
    aiDay: aiOrdinal - aiYearIndex * DAYS_PER_CROP_YEAR,
    completed: false,
    succeeded: false,
    semenSku,
    ...(sireId === undefined ? {} : { sireId }),
    ...(nitrogenTankLevelPct === undefined ? {} : { nitrogenTankLevelPct }),
  };
  const paid = pay(
    state,
    clock,
    totalCostCents,
    `Sync protocol: ${profile.label} (${semenSku} semen)`,
  );
  return {
    ok: true,
    state: {
      ...paid,
      livestock: paid.livestock.map((candidate) =>
        candidate.id === herdId
          ? {
              ...candidate,
              advancedReproduction: {
                protocols: [...retained, record],
                transfers: candidate.advancedReproduction?.transfers ?? [],
              },
            }
          : candidate,
      ),
    },
    data: { id, costCents: totalCostCents },
  };
}

// @lat: [[livestock#Livestock and apiary#Detail levels]]
/** Performs timed AI for protocols that have reached their insemination day. */
export function advanceReproductionNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
  insemination?: SyncConceptionInput,
): FarmState {
  let next = state;
  const nowDate = calendarDateFromRunDay(clock.day);
  const now = monthDayToOrdinal(nowDate.month, nowDate.day, clock.yearIndex);
  for (const herd of state.livestock) {
    for (const protocol of herd.advancedReproduction?.protocols ?? []) {
      if (protocol.completed) continue;
      if (breedable(herd.speciesId) === null) {
        next = {
          ...next,
          livestock: next.livestock.map((candidate) =>
            candidate.id !== herd.id
              ? candidate
              : {
                  ...candidate,
                  advancedReproduction: {
                    protocols:
                      candidate.advancedReproduction?.protocols.map((entry) =>
                        entry.id === protocol.id
                          ? { ...entry, completed: true, succeeded: false }
                          : entry,
                      ) ?? [],
                    transfers: candidate.advancedReproduction?.transfers ?? [],
                  },
                },
          ),
        };
        continue;
      }
      const dueDate = calendarDateFromRunDay(protocol.aiDay);
      const due = monthDayToOrdinal(
        dueDate.month,
        dueDate.day,
        protocol.aiYearIndex,
      );
      if (now < due) continue;
      const profile = SYNC_PROTOCOLS[protocol.protocolId as SyncProtocolId];
      const aiWx = weatherForRunDay({
        seed,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: protocol.aiYearIndex,
        day: protocol.aiDay,
      });
      const protocolInsemination: SyncConceptionInput | undefined =
        protocol.sireId !== undefined ||
        protocol.semenSku !== undefined ||
        protocol.nitrogenTankLevelPct !== undefined
          ? {
              ...(protocol.sireId === undefined
                ? {}
                : { sireId: protocol.sireId }),
              ...(protocol.semenSku === undefined
                ? {}
                : { semenSku: protocol.semenSku }),
              ...(protocol.nitrogenTankLevelPct === undefined
                ? {}
                : { nitrogenTankLevelPct: protocol.nitrogenTankLevelPct }),
            }
          : undefined;
      const resolvedInsemination = insemination ?? protocolInsemination;
      const conception = syncProtocolConception({
        args: {},
        tMaxC: aiWx.tMaxC,
        rhPct: aiWx.relativeHumidityPct,
        ...(resolvedInsemination === undefined
          ? {}
          : { insemination: resolvedInsemination }),
      });
      const chance = conception.probability;
      const phase = rngPhaseCoordinate(
        protocol.aiYearIndex,
        'night',
        'sync_ai',
        herd.id,
      );
      const draw = uniform(
        seed,
        'breeding.conception',
        protocol.aiDay,
        phase,
        0,
      );
      const succeeded = draw < chance * (profile?.efficacy ?? 1);
      next = {
        ...next,
        livestock: next.livestock.map((candidate) => {
          if (candidate.id !== herd.id) return candidate;
          const protocols =
            candidate.advancedReproduction?.protocols.map((entry) =>
              entry.id === protocol.id
                ? { ...entry, completed: true, succeeded }
                : entry,
            ) ?? [];
          const stillOpen =
            candidate.breeding === undefined ||
            candidate.breeding.status === 'open';
          return {
            ...candidate,
            ...(succeeded && stillOpen
              ? {
                  breeding: {
                    status: 'bred' as const,
                    daysBred: 0,
                    species: breedable(candidate.speciesId) ?? ('cow' as const),
                  },
                  breedingInputs: {
                    ...(candidate.breedingInputs ?? {}),
                    semenSku: conception.semenSku,
                    ...(conception.sireId === ''
                      ? {}
                      : { sireId: conception.sireId }),
                    ...(resolvedInsemination?.nitrogenTankLevelPct === undefined
                      ? {}
                      : {
                          nitrogenTankLevelPct:
                            resolvedInsemination.nitrogenTankLevelPct,
                        }),
                  },
                }
              : {}),
            advancedReproduction: {
              protocols,
              transfers: candidate.advancedReproduction?.transfers ?? [],
            },
          };
        }),
      };
    }
  }
  return next;
}

/** Resolves the donor's ledger genetics so the offspring inherits its EPDs. */
function donorGeneticsStamp(
  state: FarmState,
  donorHerdId: string,
): DonorGeneticsStamp {
  const records = state.genetics?.records ?? [];
  const donorRecords = records.filter(
    (record) => record.herdId === donorHerdId,
  );
  const epds: Record<string, number> = {};
  for (const record of donorRecords) {
    for (const [trait, value] of Object.entries(record.epds ?? {})) {
      if (typeof value === 'number' && Number.isFinite(value)) {
        epds[trait] = Math.round((epds[trait] ?? 0) + value * 100) / 100;
      }
    }
  }
  const genetics = resolveCalvingGenetics(records, undefined, donorHerdId);
  return {
    herdId: donorHerdId,
    epds,
    inbreedingPct: genetics.inbreedingPct,
  };
}

/** Retires the oldest transfer records so one more can be appended. */
function prunedTransfers(
  transfers: readonly EmbryoTransferRecord[],
): readonly EmbryoTransferRecord[] {
  if (transfers.length < FOUNDATION_BOUNDS.maxEmbryoTransfers) return transfers;
  return transfers.slice(
    transfers.length - FOUNDATION_BOUNDS.maxEmbryoTransfers + 1,
  );
}

/** Transfers one embryo from a donor herd into a recipient herd. */
export function transferEmbryo(
  state: FarmState,
  donorHerdId: string,
  recipientHerdId: string,
  clock: SimClock,
  seed: string,
): ReproductionResult {
  if (donorHerdId === recipientHerdId) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const donor = state.livestock.find((herd) => herd.id === donorHerdId);
  const recipient = state.livestock.find((herd) => herd.id === recipientHerdId);
  if (donor === undefined || recipient === undefined) {
    return { ok: false, code: 'UNKNOWN_HERD' };
  }
  const donorSpecies = breedable(donor.speciesId);
  const recipientSpecies = breedable(recipient.speciesId);
  if (
    donorSpecies === null ||
    recipientSpecies === null ||
    donorSpecies !== recipientSpecies
  ) {
    return {
      ok: false,
      code:
        donor.speciesId === 'feedlot' || recipient.speciesId === 'feedlot'
          ? FEEDLOT_NOT_BREEDABLE
          : 'WRONG_SPECIES',
    };
  }
  // The recipient must be open, old enough and in condition to carry a calf.
  const recipientReadiness = reproductionReadiness(recipient);
  if (!recipientReadiness.ready) {
    return notReadyResult(recipient, recipientReadiness, 'recipient');
  }
  // Donors must be open and meet the same breeding floor before flushing.
  const donorReadiness = reproductionReadiness(donor);
  if (!donorReadiness.ready) {
    return notReadyResult(donor, donorReadiness, 'donor');
  }
  if (state.finance.cashCents < embryoTransferCostCents(recipientSpecies)) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    'night',
    'embryo_transfer',
    `${donorHerdId}:${recipientHerdId}`,
  );
  const succeeded =
    uniform(seed, 'breeding.conception', clock.day, phase, 0) <
    EMBRYO_TRANSFER_SUCCESS;
  const stamp = donorGeneticsStamp(state, donorHerdId);
  const nextSequence =
    state.livestock.reduce((max, herd) => {
      for (const transfer of herd.advancedReproduction?.transfers ?? []) {
        const suffix = Number(
          transfer.id.slice(transfer.id.lastIndexOf('-') + 1),
        );
        if (Number.isFinite(suffix) && suffix > max) return suffix;
      }
      return max;
    }, 0) + 1;
  const record: EmbryoTransferRecord = {
    id: `ET-${clock.yearIndex}-${clock.day}-${recipientHerdId}-${nextSequence}`,
    donorHerdId,
    recipientHerdId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    succeeded,
    donorGenetics: stamp,
  };
  const gestationDays =
    BREEDING_WINDOWS[recipientSpecies]?.gestationDays ?? 283;
  const dueOrdinal = clock.day + gestationDays;
  const dueYearOffset = Math.floor((dueOrdinal - 1) / DAYS_PER_CROP_YEAR);
  const dueDay = dueOrdinal - dueYearOffset * DAYS_PER_CROP_YEAR;
  const costCents = embryoTransferCostCents(recipientSpecies);
  const paid = pay(
    state,
    clock,
    costCents,
    `Embryo transfer: ${donorHerdId} -> ${recipientHerdId}`,
  );
  return {
    ok: true,
    state: {
      ...paid,
      livestock: paid.livestock.map((candidate) => {
        if (candidate.id === recipientHerdId) {
          return {
            ...candidate,
            ...(succeeded
              ? {
                  breeding: {
                    status: 'bred' as const,
                    daysBred: 0,
                    species: recipientSpecies,
                  },
                  embryoDonorGenetics: stamp,
                }
              : {}),
            advancedReproduction: {
              protocols: candidate.advancedReproduction?.protocols ?? [],
              transfers: [
                ...prunedTransfers(
                  candidate.advancedReproduction?.transfers ?? [],
                ),
                record,
              ],
            },
          };
        }
        if (candidate.id === donorHerdId) {
          return {
            ...candidate,
            advancedReproduction: {
              protocols: candidate.advancedReproduction?.protocols ?? [],
              transfers: [
                ...prunedTransfers(
                  candidate.advancedReproduction?.transfers ?? [],
                ),
                record,
              ],
            },
          };
        }
        return candidate;
      }),
      ...(succeeded
        ? {
            scheduled: [
              ...paid.scheduled,
              {
                id: `BREED-ET-${recipientHerdId}-${clock.yearIndex}-${clock.day}`,
                dueDay,
                kind: 'parturition',
                // Forecast only: the recipient's `breeding.daysBred` drives
                // the real Night birth; this row is a due-date projection.
                forecastOnly: true as const,
                sourceHerdId: recipientHerdId,
                amountCents: null,
                dueYearIndex: clock.yearIndex + dueYearOffset,
                productId: recipient.speciesId,
                quantity: 1,
                unit: 'head',
              },
            ],
          }
        : {}),
    },
    data: { id: record.id, costCents },
  };
}

/** Agent-visible reproduction alerts for pending timed AI and failed conception. */
export function advancedReproductionAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires: string;
  readonly enablingTool: string;
  readonly data?: Record<string, unknown>;
}[] {
  const nowDate = calendarDateFromRunDay(state.clock.day);
  const now = monthDayToOrdinal(
    nowDate.month,
    nowDate.day,
    state.clock.yearIndex,
  );
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    requires: string;
    enablingTool: string;
    data?: Record<string, unknown>;
  }[] = [];
  for (const herd of state.livestock) {
    const protocols = herd.advancedReproduction?.protocols ?? [];
    const incomplete = protocols.filter((protocol) => !protocol.completed);
    for (const protocol of incomplete) {
      const dueDate = calendarDateFromRunDay(protocol.aiDay);
      const due = monthDayToOrdinal(
        dueDate.month,
        dueDate.day,
        protocol.aiYearIndex,
      );
      alerts.push({
        id: `repro:${protocol.id}`,
        kind: 'event',
        message: `Timed AI due on ${herd.id} day ${protocol.aiDay} year ${protocol.aiYearIndex}${now > due ? ' (overdue)' : ''}; call get_advanced_reproduction_status`,
        severity: now > due ? 'high' : 'medium',
        requires:
          'timed AI resolves at Night; get_advanced_reproduction_status to confirm',
        enablingTool: 'get_advanced_reproduction_status',
        data: {
          herdId: herd.id,
          protocolId: protocol.id,
          aiDay: protocol.aiDay,
          aiYearIndex: protocol.aiYearIndex,
          completed: false,
        },
      });
    }
    // A failed conception leaves the herd open with no pending record. Raise
    // one recovery alert until the agent books another attempt.
    if (incomplete.length === 0 && protocols.length > 0) {
      const latest = protocols[protocols.length - 1];
      if (latest?.completed && !latest.succeeded) {
        alerts.push({
          id: `repro:failed:${latest.id}`,
          kind: 'event',
          message: `Timed AI on ${herd.id} day ${latest.aiDay} year ${latest.aiYearIndex} failed to conceive (succeeded:false); book another protocol with schedule_sync_protocol`,
          severity: 'medium',
          requires:
            'failed timed-AI conception; herd is open for a retry with schedule_sync_protocol',
          enablingTool: 'schedule_sync_protocol',
          data: {
            herdId: herd.id,
            protocolId: latest.id,
            aiDay: latest.aiDay,
            aiYearIndex: latest.aiYearIndex,
            completed: true,
            succeeded: false,
          },
        });
      }
    }
  }
  return alerts;
}
