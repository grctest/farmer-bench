/** Single engine authority for settling tick-level night emergencies. */
import { dumpedMilkLossCents } from './dairy-operations.ts';
import { ORG_OWNER_ID } from './delegation.ts';
import {
  NIGHT_EMERGENCY_HOURS,
  NIGHT_EMERGENCY_KINDS,
  type NightEmergencyKind,
  type NightEmergencyOutcome,
  reserveDrawCostCents,
  resolveNightEmergency,
} from './labour-management.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { appendHerdMovement } from './livestock-movements.ts';
import {
  livestockWriteOffEntries,
  removeHeadAndValue,
} from './livestock-value.ts';
import type { FarmState } from './state/types.ts';
import { unattendedLossCoverFactor } from './task-assignments.ts';
import { BURST_PIPE_REPAIR_COST_CENTS } from './water-rights.ts';

/**
 * On-call overtime is priced from the stored wage of the reserved hands, never
 * a caller number. The reserve records a head count rather than an id, so the
 * highest employed hand's wage is the fail-closed ceiling (cover is never
 * cheaper than any hand the bond could draw); the published 2,000c fallback
 * applies only when no hand is employed.
 */
export function onCallWageCents(state: FarmState): number {
  const wages = (state.labour?.workers ?? [])
    .filter(
      (worker) =>
        worker.employed &&
        worker.id !== ORG_OWNER_ID &&
        Number.isSafeInteger(worker.hourlyWageCents) &&
        worker.hourlyWageCents > 0,
    )
    .map((worker) => worker.hourlyWageCents);
  return wages.length === 0 ? 2000 : Math.max(...wages);
}

/** Shared once-key for a resolved night emergency on a crop-year day. */
export function nightEmergencyNoticeId(
  kind: NightEmergencyKind,
  yearIndex: number,
  day: number,
): string {
  return `NOTICE-NIGHT-EMERGENCY-${kind}-${yearIndex}-${day}`;
}

/** Published loss shape for one uncovered emergency kind. */
export interface NightEmergencyLossView {
  readonly stockLostHead?: number;
  readonly productLostUnits?: number;
  readonly repairBillCents?: number;
}

/** One entry of the published pre-call emergency schedule. */
export interface NightEmergencyScheduleEntry {
  readonly kind: NightEmergencyKind;
  readonly hours: number;
  readonly wageCentsPerHour: number;
  readonly drawCents: number;
  readonly uncoveredLoss: NightEmergencyLossView;
}

/**
 * Full pre-call emergency schedule for the current state: kinds, per-kind
 * hours, state-derived on-call wage, covered draw cost and uncovered loss.
 * The bond an agent sizes before Night is checkable against `maxDrawCents`.
 */
export function nightEmergencyScheduleForState(state: FarmState): {
  readonly emergencySchedule: readonly NightEmergencyScheduleEntry[];
  readonly maxDrawCents: number;
} {
  const wageCentsPerHour = onCallWageCents(state);
  const coolerUnitsAtRisk = state.livestock
    .filter((herd) => herd.speciesId === 'dairy_cow')
    .reduce((total, herd) => total + (herd.productUnits ?? 0), 0);
  const emergencySchedule = NIGHT_EMERGENCY_KINDS.map((kind) => {
    const hours = NIGHT_EMERGENCY_HOURS[kind];
    const uncoveredLoss: NightEmergencyLossView =
      kind === 'night_calving'
        ? { stockLostHead: 1 }
        : kind === 'cooler_failure'
          ? { productLostUnits: coolerUnitsAtRisk }
          : { repairBillCents: BURST_PIPE_REPAIR_COST_CENTS };
    return {
      kind,
      hours,
      wageCentsPerHour,
      drawCents: reserveDrawCostCents(hours, wageCentsPerHour),
      uncoveredLoss,
    };
  });
  return {
    emergencySchedule,
    maxDrawCents: Math.max(
      0,
      ...emergencySchedule.map((entry) => entry.drawCents),
    ),
  };
}

/** Input for one engine-level night emergency settlement. */
export interface SettleNightEmergencyInput {
  readonly kind: NightEmergencyKind;
  readonly herdId?: string;
}

/** Resolved emergency economics returned to tool and Night callers. */
export interface NightEmergencySettlementResult {
  readonly covered: boolean;
  readonly costCents: number;
  readonly bondAfterCents: number;
  readonly lossCents: number;
  readonly stockLostHead: number;
  readonly uncoveredStockLostHead: number;
  readonly taskCoverFactor: number;
  readonly productLostUnits: number;
  readonly repairBillCents: number;
  readonly wageCentsPerHour: number;
  readonly hoursNeeded: number;
  readonly noticeId: string;
}

/** Settlement outcome: already-resolved days are non-destructive. */
export interface NightEmergencySettlement {
  readonly state: FarmState;
  readonly alreadyResolved: boolean;
  readonly existingMessage?: string;
  readonly result?: NightEmergencySettlementResult;
}

/** Shared ungated resolver: covered path posts wages, uncovered applies losses. */
export function settleNightEmergency(
  state: FarmState,
  input: SettleNightEmergencyInput,
): NightEmergencySettlement {
  const { kind } = input;
  const clock = state.clock;
  const noticeId = nightEmergencyNoticeId(kind, clock.yearIndex, clock.day);
  const existing = state.notices.find((notice) => notice.id === noticeId);
  if (existing !== undefined) {
    return {
      state,
      alreadyResolved: true,
      existingMessage: existing.message,
    };
  }
  const herdId =
    input.herdId !== undefined && input.herdId.length > 0
      ? input.herdId
      : undefined;
  const wageCentsPerHour = onCallWageCents(state);
  const hoursNeeded = NIGHT_EMERGENCY_HOURS[kind];
  const targetCoolerHerds = state.livestock
    .filter(
      (candidate) =>
        candidate.speciesId === 'dairy_cow' &&
        (herdId === undefined || candidate.id === herdId),
    )
    .map((candidate) => candidate.id);
  const coolerUnitsAtRisk = state.livestock
    .filter((candidate) => targetCoolerHerds.includes(candidate.id))
    .reduce((total, candidate) => total + (candidate.productUnits ?? 0), 0);
  const outcome: NightEmergencyOutcome = resolveNightEmergency({
    kind,
    hoursNeeded,
    wageCentsPerHour,
    onCallHead: state.labourReserve?.onCallHead,
    bondCents: state.labourReserve?.bondCents,
    ...(kind === 'cooler_failure'
      ? { loss: { productLostUnits: coolerUnitsAtRisk } }
      : {}),
  });
  const priorOnCallHead = state.labourReserve?.onCallHead;
  const reserve = {
    ...(priorOnCallHead === undefined ? {} : { onCallHead: priorOnCallHead }),
    bondCents: outcome.bondAfterCents,
    lastDrawYearIndex: clock.yearIndex,
    lastDrawDay: clock.day,
  };
  if (outcome.covered) {
    const ledger = postLedgerEntry(
      state.ledger,
      clock,
      `Night emergency ${kind} covered by reserve`,
      [
        {
          accountId: 'labor',
          direction: 'debit',
          amountCents: outcome.costCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: outcome.costCents,
        },
      ],
    );
    const nextState: FarmState = {
      ...state,
      labourReserve: reserve,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...state.notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'NIGHT_EMERGENCY_COVERED',
          message: outcome.note,
          enablingTool: 'resolve_night_emergency',
        },
      ],
    };
    return {
      state: nextState,
      alreadyResolved: false,
      result: {
        covered: true,
        costCents: outcome.costCents,
        bondAfterCents: outcome.bondAfterCents,
        lossCents: 0,
        stockLostHead: 0,
        uncoveredStockLostHead: 0,
        taskCoverFactor: 1,
        productLostUnits: 0,
        repairBillCents: 0,
        wageCentsPerHour,
        hoursNeeded,
        noticeId,
      },
    };
  }
  const lossCoverFactor =
    kind === 'night_calving'
      ? unattendedLossCoverFactor(state, clock.yearIndex, clock.day)
      : 1;
  const coveredStockLostHead =
    kind === 'night_calving'
      ? Math.floor(outcome.stockLostHead * lossCoverFactor)
      : outcome.stockLostHead;
  let next: FarmState = {
    ...state,
    labourReserve: reserve,
    notices: [
      ...state.notices,
      {
        id: noticeId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'NIGHT_EMERGENCY_LOSS',
        message: outcome.note,
        enablingTool: 'resolve_night_emergency',
      },
    ],
  };
  if (kind === 'night_calving' && outcome.stockLostHead > 0) {
    const target =
      (herdId === undefined
        ? undefined
        : next.livestock.find((herd) => herd.id === herdId)) ??
      next.livestock.find((herd) => herd.head > 0);
    if (target !== undefined) {
      const lost = Math.min(coveredStockLostHead, target.head);
      const removal =
        lost > 0 ? removeHeadAndValue(target, lost, { status: 'dead' }) : null;
      const updatedHerd =
        removal === null
          ? target
          : appendHerdMovement(removal.herd, {
              kind: 'death',
              head: lost,
              yearIndex: clock.yearIndex,
              day: clock.day,
              premisesId: target.premisesId ?? `PREM-${target.id}`,
              note: 'night calving emergency loss',
              ...(removal.removedAnimalIds.length === 0
                ? {}
                : { animalIds: removal.removedAnimalIds.slice(0, 500) }),
            });
      next = {
        ...next,
        livestock: next.livestock.map((herd) =>
          herd.id === target.id ? updatedHerd : herd,
        ),
      };
      const writeOffEntries = livestockWriteOffEntries(
        removal?.valueRemovedCents ?? 0,
      );
      if (writeOffEntries.length > 0) {
        next = {
          ...next,
          ledger: postLedgerEntry(
            next.ledger,
            clock,
            `Night calving livestock write-off: ${target.id}`,
            writeOffEntries,
          ),
        };
      }
    }
  }
  if (kind === 'cooler_failure' && outcome.productLostUnits > 0) {
    let ledger = next.ledger;
    for (const herd of next.livestock) {
      if (!targetCoolerHerds.includes(herd.id)) continue;
      const units = herd.productUnits ?? 0;
      if (units <= 0) continue;
      const lossCents = dumpedMilkLossCents({
        productUnits: units,
        ...(herd.milkFatPct === undefined ? {} : { fatPct: herd.milkFatPct }),
        ...(herd.milkProteinPct === undefined
          ? {}
          : { proteinPct: herd.milkProteinPct }),
        ...(herd.scc === undefined ? {} : { scc: herd.scc }),
      });
      if (lossCents <= 0) continue;
      ledger = postLedgerEntry(
        ledger,
        clock,
        `Dumped bulk milk loss: ${herd.id}`,
        [
          {
            accountId: 'losses',
            direction: 'debit',
            amountCents: lossCents,
          },
          {
            accountId: 'livestock_sales',
            direction: 'credit',
            amountCents: lossCents,
          },
        ],
      );
    }
    next = {
      ...next,
      ledger,
      livestock: next.livestock.map((herd) =>
        targetCoolerHerds.includes(herd.id)
          ? { ...herd, productUnits: 0 }
          : herd,
      ),
    };
  }
  if (kind === 'burst_pipe' && outcome.repairBillCents > 0) {
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      'Burst pipe repair after uncovered night emergency',
      [
        {
          accountId: 'repairs',
          direction: 'debit',
          amountCents: outcome.repairBillCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: outcome.repairBillCents,
        },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  }
  return {
    state: next,
    alreadyResolved: false,
    result: {
      covered: false,
      costCents: 0,
      bondAfterCents: outcome.bondAfterCents,
      lossCents: outcome.lossCents,
      stockLostHead: coveredStockLostHead,
      uncoveredStockLostHead: outcome.stockLostHead,
      taskCoverFactor: lossCoverFactor,
      productLostUnits: outcome.productLostUnits,
      repairBillCents: outcome.repairBillCents,
      wageCentsPerHour,
      hoursNeeded,
      noticeId,
    },
  };
}
