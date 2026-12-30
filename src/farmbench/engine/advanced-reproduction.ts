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
import { conditionScoreFromHealth } from './livestock-reserves.ts';
import { FOUNDATION_BOUNDS } from './state/foundation-seams.ts';
import type {
  EmbryoTransferRecord,
  SyncProtocolRecord,
} from './state/herd-state.ts';
import type { FarmState } from './state/types.ts';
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
    efficacy: 1.05,
  },
  presynch: {
    label: 'Presynch timed AI',
    daysToAi: 14,
    costCents: 26_000,
    efficacy: 1.0,
  },
  co_synch: {
    label: 'Cosynch timed AI',
    daysToAi: 7,
    costCents: 38_000,
    efficacy: 1.1,
  },
} as const;

/** One synchronisation protocol id. */
export type SyncProtocolId = keyof typeof SYNC_PROTOCOLS;

/** Cost of one embryo transfer attempt. */
export const EMBRYO_TRANSFER_COST_CENTS = 250_000;

/** Base success share for an embryo transfer. */
export const EMBRYO_TRANSFER_SUCCESS = 0.5;

/** True when a string names a published synchronisation protocol. */
export function isSyncProtocolId(value: string): value is SyncProtocolId {
  return Object.hasOwn(SYNC_PROTOCOLS, value);
}

/** Result of an advanced reproduction action. */
export type ReproductionResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | { readonly ok: false; readonly code: string };

/** Mirrors the readiness floor of the established breed action. */
function isBreedingReady(
  herd: import('./state/herd-state.ts').HerdState,
): boolean {
  const species = breedable(herd.speciesId);
  if (species === null) return false;
  const window = BREEDING_WINDOWS[species];
  if (window === undefined) return false;
  const age = herd.daysSinceBirth ?? window.minAgeDays;
  const condition = Math.max(
    1,
    Math.min(
      5,
      herd.conditionScore ??
        conditionScoreFromHealth(
          Math.max(0, Math.min(100, herd.healthPct ?? 100)),
        ),
    ),
  );
  return breedingReady(
    {
      id: herd.id,
      ageDays: Math.max(0, age),
      conditionScore: condition,
      status: herd.breeding?.status ?? 'open',
      daysBred: Math.max(0, herd.breeding?.daysBred ?? 0),
    },
    species,
  );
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
  protocolId: SyncProtocolId,
  clock: SimClock,
): ReproductionResult {
  const profile = SYNC_PROTOCOLS[protocolId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  if (breedable(herd.speciesId) === null) {
    return {
      ok: false,
      code:
        herd.speciesId === 'feedlot' ? FEEDLOT_NOT_BREEDABLE : 'WRONG_SPECIES',
    };
  }
  if (!isBreedingReady(herd)) {
    return { ok: false, code: 'BREEDING_NOT_READY' };
  }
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
  if (state.finance.cashCents < profile.costCents) {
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
    protocolId,
    startedYearIndex: clock.yearIndex,
    startedDay: clock.day,
    aiYearIndex,
    aiDay: aiOrdinal - aiYearIndex * DAYS_PER_CROP_YEAR,
    completed: false,
    succeeded: false,
  };
  const paid = pay(
    state,
    clock,
    profile.costCents,
    `Sync protocol: ${profile.label}`,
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
    data: { id, costCents: profile.costCents },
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
      const chance = syncProtocolConception({
        args: {},
        tMaxC: aiWx.tMaxC,
        rhPct: aiWx.relativeHumidityPct,
        ...(insemination === undefined ? {} : { insemination }),
      }).probability;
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
  if (
    breedable(donor.speciesId) === null ||
    breedable(donor.speciesId) !== breedable(recipient.speciesId)
  ) {
    return {
      ok: false,
      code:
        donor.speciesId === 'feedlot' || recipient.speciesId === 'feedlot'
          ? FEEDLOT_NOT_BREEDABLE
          : 'WRONG_SPECIES',
    };
  }
  if (
    recipient.breeding !== undefined &&
    recipient.breeding.status !== 'open'
  ) {
    return { ok: false, code: 'BREEDING_NOT_READY' };
  }
  // Same age/condition floor as natural service and timed AI: a recipient
  // that is too young or too thin cannot carry the embryo.
  if (!isBreedingReady(recipient)) {
    return { ok: false, code: 'BREEDING_NOT_READY' };
  }
  const transfers = recipient.advancedReproduction?.transfers ?? [];
  const globalTransfers = state.livestock.reduce(
    (count, herd) => count + (herd.advancedReproduction?.transfers.length ?? 0),
    0,
  );
  if (globalTransfers >= FOUNDATION_BOUNDS.maxEmbryoTransfers) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < EMBRYO_TRANSFER_COST_CENTS) {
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
  const record: EmbryoTransferRecord = {
    id: `ET-${clock.yearIndex}-${clock.day}-${recipientHerdId}-${globalTransfers + 1}`,
    donorHerdId,
    recipientHerdId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    succeeded,
    donorGenetics: stamp,
  };
  const gestationDays =
    BREEDING_WINDOWS[breedable(recipient.speciesId) ?? 'cow']?.gestationDays ??
    283;
  const dueOrdinal = clock.day + gestationDays;
  const dueYearOffset = Math.floor((dueOrdinal - 1) / DAYS_PER_CROP_YEAR);
  const dueDay = dueOrdinal - dueYearOffset * DAYS_PER_CROP_YEAR;
  const paid = pay(
    state,
    clock,
    EMBRYO_TRANSFER_COST_CENTS,
    `Embryo transfer: ${donorHerdId} -> ${recipientHerdId}`,
  );
  return {
    ok: true,
    state: {
      ...paid,
      livestock: paid.livestock.map((candidate) =>
        candidate.id === recipientHerdId
          ? {
              ...candidate,
              ...(succeeded
                ? {
                    breeding: {
                      status: 'bred' as const,
                      daysBred: 0,
                      species:
                        breedable(candidate.speciesId) ?? ('cow' as const),
                    },
                    embryoDonorGenetics: stamp,
                  }
                : {}),
              advancedReproduction: {
                protocols: candidate.advancedReproduction?.protocols ?? [],
                transfers: [...transfers, record],
              },
            }
          : candidate,
      ),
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
    data: { id: record.id, costCents: EMBRYO_TRANSFER_COST_CENTS },
  };
}

/** Agent-visible reproduction alerts for pending timed AI. */
export function advancedReproductionAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires: string;
  readonly enablingTool: string;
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
  }[] = [];
  for (const herd of state.livestock) {
    for (const protocol of herd.advancedReproduction?.protocols ?? []) {
      if (protocol.completed) continue;
      const dueDate = calendarDateFromRunDay(protocol.aiDay);
      const due = monthDayToOrdinal(
        dueDate.month,
        dueDate.day,
        protocol.aiYearIndex,
      );
      alerts.push({
        id: `repro:${protocol.id}`,
        kind: 'event',
        message: `Timed AI due on ${herd.id}${now > due ? ' (overdue)' : ''}; call get_advanced_reproduction_status`,
        severity: now > due ? 'high' : 'medium',
        requires:
          'timed AI resolves at Night; get_advanced_reproduction_status to confirm',
        enablingTool: 'get_advanced_reproduction_status',
      });
    }
  }
  return alerts;
}
