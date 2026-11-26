/**
 * Authoritative livestock sale gate.
 *
 * Every live-animal and livestock-product outlet funnels through this helper so
 * arrival standstill, herd quarantine, withdrawal and movement certification
 * cannot be bypassed by choosing a different handler.
 */
import {
  matchingWithdrawalActive,
  type ResidueTestResult,
  residueTestOutcome,
  traceabilityComplete,
} from './food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { saleGateForHerd } from './livestock-cohorts.ts';
import { feedSafetyAssay, isLotQuarantined } from './livestock-depth.ts';
import { herdQuarantined } from './livestock-disease.ts';
import {
  weanedCalfProductId,
  weanedHeadPremiumCents,
} from './livestock-growth.ts';
import { arrivalStandstill } from './livestock-husbandry.ts';
import {
  certificateForHerd,
  movementEvasionFromHerd,
} from './livestock-movements.ts';
import { weanedHerdNavCents } from './livestock-value.ts';
import type { FarmState, HerdState, InventoryLotState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** Movement ids whose standstill-evasion fine has already been posted. */
    readonly livestockEvasionFines?: Readonly<Record<string, true>>;
  }
}

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]

/** Stable result codes published by the authoritative livestock sale gate. */
export const LIVESTOCK_SALE_GATE_CODES = {
  OK: 'OK',
  STANDSTILL_BLOCK: 'STANDSTILL_BLOCK',
  QUARANTINE_BLOCK: 'QUARANTINE_BLOCK',
  WITHDRAWAL_BLOCKED: 'WITHDRAWAL_BLOCKED',
  WITHDRAWAL_ACTIVE: 'WITHDRAWAL_ACTIVE',
  COHORT_MIXED_WITHDRAWAL: 'COHORT_MIXED_WITHDRAWAL',
  DEADSTOCK_NOT_SALEABLE: 'DEADSTOCK_NOT_SALEABLE',
  CERTIFICATE_REQUIRED: 'CERTIFICATE_REQUIRED',
} as const;

/** Union of the codes the gate can publish. */
export type LivestockSaleGateCode =
  (typeof LIVESTOCK_SALE_GATE_CODES)[keyof typeof LIVESTOCK_SALE_GATE_CODES];

/** Maximum fine (cents) posted for an unreported movement that evaded a standstill. */
export const UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000;

/** Evasion marker carried from a movement permit into the sale gate. */
export interface LivestockMovementEvasion {
  readonly pathogen: string;
  /** Ledger row that recorded the evasion; makes the fine once-only. */
  readonly movementId?: string;
}

/** Resolvable tool that can clear each structural gate. */
export function livestockSaleEnablingTool(code: LivestockSaleGateCode): string {
  switch (code) {
    case 'STANDSTILL_BLOCK':
      return 'manage_livestock action:standstill_status';
    case 'QUARANTINE_BLOCK':
      return 'manage_livestock action:standstill_status';
    case 'CERTIFICATE_REQUIRED':
      return 'manage_livestock action:movement';
    case 'DEADSTOCK_NOT_SALEABLE':
      return 'manage_livestock action:depopulate';
    default:
      return 'manage_livestock action:inspect';
  }
}

/** Food-safety hold published by the one lot gate shared by every outlet. */
export interface LotFoodSafetyBlock {
  readonly code: 'LOT_QUARANTINED' | 'FEED_SAFETY_HOLD';
  readonly lotId: string;
  readonly assay: 'safe' | 'suspect' | 'contaminated';
}

/** Rejects quarantined or unsafe lots before any sale can move inventory. */
export function lotFoodSafetyBlock(
  lots: readonly InventoryLotState[],
): LotFoodSafetyBlock | null {
  for (const lot of lots) {
    if (isLotQuarantined(lot)) {
      return { code: 'LOT_QUARANTINED', lotId: lot.id, assay: 'contaminated' };
    }
    const assay = feedSafetyAssay(lot);
    if (assay !== 'safe') {
      return { code: 'FEED_SAFETY_HOLD', lotId: lot.id, assay };
    }
  }
  return null;
}

/**
 * One residue/foreign-matter draw for every sale outlet. The coordinate lives
 * in `residueTestOutcome` (seed + product + lot only), so a retry on another
 * day or phase cannot re-roll a lot.
 */
export function livestockResidueTest(input: {
  readonly state: FarmState;
  readonly productId: string;
  readonly lots: readonly InventoryLotState[];
  readonly seed?: string;
}): ResidueTestResult {
  const lot =
    input.lots.find((candidate) => candidate.quantity > 0) ?? input.lots[0];
  return residueTestOutcome({
    seed: input.seed ?? 'farmbench',
    productId: input.productId,
    lotId: lot?.id ?? input.productId,
    clock: input.state.clock,
    withdrawalActive: matchingWithdrawalActive(
      input.state.livestock,
      input.productId,
      input.state.clock.ticks,
    ),
    traceable: lot !== undefined && traceabilityComplete(lot),
  });
}

/** Inputs consumed by the authoritative gate; callers never pass a code. */
export interface LivestockSaleGateInput {
  /** Herd being sold, culled, processed or drawn for a product sale. */
  readonly herd: HerdState;
  /** Calendar ordinal (yearIndex * 365 + day) used for arrival and certificate checks. */
  readonly ordinal: number;
  /** Tick clock used for treatment withdrawal clocks. */
  readonly currentTick: number;
  /** Optional per-animal scope for a subset sale. */
  readonly animalIds?: readonly string[];
  /** Evasion marker returned by a movement permit (`permit.evasion`). */
  readonly evasion?: LivestockMovementEvasion | null;
}

/** Structured gate outcome returned to every sale outlet. */
export interface LivestockSaleGateResult {
  /** State after any deterministic evasion fine has been posted. */
  readonly state: FarmState;
  readonly allowed: boolean;
  readonly code: LivestockSaleGateCode;
  readonly reason: string;
  /** Resolvable tool that can clear the gate before the next sale attempt. */
  readonly enablingTool: string;
  /** Days left on the arrival standstill; non-zero only for STANDSTILL_BLOCK. */
  readonly daysRemaining: number;
  readonly withdrawalTicksRemaining: number;
  readonly blockingTreatmentId: string | null;
  readonly blockedIds: readonly string[];
  /** Certificate that satisfied the prerequisite, or null when absent. */
  readonly certificateId: string | null;
  /** Weaned young stock whose value is already recognised on the herd. */
  readonly weanedHead: number;
  readonly weanedHeadPremiumCents: number;
  readonly weanedCalfProductId: string;
  /** NAV basis that readouts and sales both consume. */
  readonly navCents: number;
  readonly pathogen: string | undefined;
  readonly evasionFineCents: number;
  readonly evasionFinePosted: boolean;
}

/** Posts the bounded deterministic fine for an unreported standstill evasion. */
export function postEvasionFine(
  state: FarmState,
  evasion: LivestockMovementEvasion | null | undefined,
): {
  readonly state: FarmState;
  readonly fineCents: number;
  readonly posted: boolean;
} {
  if (evasion === null || evasion === undefined) {
    return { state, fineCents: 0, posted: false };
  }
  if (
    evasion.movementId !== undefined &&
    state.extendedSystems?.livestockEvasionFines?.[evasion.movementId] === true
  ) {
    return { state, fineCents: 0, posted: false };
  }
  const fineCents = Math.min(
    UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
    Math.max(0, state.finance.cashCents),
  );
  if (!Number.isSafeInteger(fineCents) || fineCents <= 0) {
    return { state, fineCents: 0, posted: false };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Unreported movement fine (${evasion.pathogen})`,
    [
      { accountId: 'fines', direction: 'debit', amountCents: fineCents },
      { accountId: 'cash', direction: 'credit', amountCents: fineCents },
    ],
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ...(evasion.movementId === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              livestockEvasionFines: {
                ...(state.extendedSystems?.livestockEvasionFines ?? {}),
                [evasion.movementId]: true as const,
              },
            },
          }),
    },
    fineCents,
    posted: true,
  };
}

/**
 * The single authoritative sale-gate check. Order is deliberate: a fresh
 * arrival is a standstill even when the same event also left no paperwork,
 * quarantine outranks withdrawal, and certification is the last prerequisite.
 */
export function livestockSaleGate(
  state: FarmState,
  input: LivestockSaleGateInput,
): LivestockSaleGateResult {
  const { herd, ordinal, currentTick, animalIds } = input;
  const base = {
    state,
    evasionFineCents: 0,
    evasionFinePosted: false,
    withdrawalTicksRemaining: 0,
    blockingTreatmentId: null,
    blockedIds: [] as readonly string[],
    certificateId: null as string | null,
    weanedHead:
      Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead as number) > 0
        ? Math.min(herd.head, herd.weanedHead as number)
        : 0,
    weanedHeadPremiumCents:
      Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead as number) > 0
        ? weanedHeadPremiumCents(
            herd.speciesId,
            Math.min(herd.head, herd.weanedHead as number),
          )
        : 0,
    weanedCalfProductId: weanedCalfProductId(herd.speciesId),
    navCents: weanedHerdNavCents(herd),
    pathogen: herd.disease?.pathogen,
    enablingTool: '' as string,
  };

  const arrival = arrivalStandstill(
    herd.movements,
    ordinal,
    herd.purchaseOnFile,
  );
  if (arrival.blocked) {
    return {
      ...base,
      allowed: false,
      code: 'STANDSTILL_BLOCK',
      reason: arrival.note,
      enablingTool: livestockSaleEnablingTool('STANDSTILL_BLOCK'),
      daysRemaining: arrival.daysRemaining,
    };
  }
  if (herdQuarantined(herd)) {
    return {
      ...base,
      allowed: false,
      code: 'QUARANTINE_BLOCK',
      reason: `herd ${herd.id} is under a disease quarantine`,
      enablingTool: livestockSaleEnablingTool('QUARANTINE_BLOCK'),
      daysRemaining: 0,
    };
  }

  const withdrawal = saleGateForHerd(
    herd,
    herd.treatments ?? [],
    currentTick,
    animalIds,
  );
  if (!withdrawal.allowed) {
    return {
      ...base,
      allowed: false,
      code: withdrawal.code,
      reason: `herd ${herd.id} sale blocked by withdrawal gate`,
      enablingTool: livestockSaleEnablingTool(withdrawal.code),
      daysRemaining: 0,
      withdrawalTicksRemaining: withdrawal.withdrawalTicksRemaining,
      blockingTreatmentId: withdrawal.blockingTreatmentId,
      blockedIds: withdrawal.blockedIds,
    };
  }

  const certificateId = certificateForHerd(herd, ordinal);
  if (certificateId === null) {
    return {
      ...base,
      allowed: false,
      code: 'CERTIFICATE_REQUIRED',
      reason: `herd ${herd.id} has movements on file but no movement certificate`,
      enablingTool: livestockSaleEnablingTool('CERTIFICATE_REQUIRED'),
      daysRemaining: 0,
    };
  }

  const evasion = input.evasion ?? movementEvasionFromHerd(herd) ?? undefined;
  const fine = postEvasionFine(state, evasion);
  return {
    ...base,
    state: fine.state,
    evasionFineCents: fine.fineCents,
    evasionFinePosted: fine.posted,
    allowed: true,
    code: 'OK',
    reason: 'livestock sale gate cleared',
    enablingTool: livestockSaleEnablingTool('OK'),
    daysRemaining: 0,
    certificateId,
  };
}
