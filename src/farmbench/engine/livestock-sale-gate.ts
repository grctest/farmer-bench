/**
 * Authoritative livestock sale gate.
 *
 * Every live-animal and livestock-product outlet funnels through this helper so
 * arrival standstill, herd quarantine, withdrawal and movement certification
 * cannot be bypassed by choosing a different handler.
 */
import { match } from 'ts-pattern';
import { CULL_PRODUCT_BY_SPECIES } from './animal-enterprises.ts';
import {
  lotWithdrawalProbe,
  matchingWithdrawalActive,
  type ResidueTestResult,
  residueTestAcrossLots,
} from './food-safety.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  type LedgerEntry,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { DEFAULT_CULL_PRICE_CENTS_PER_KG } from './livestock-breeding.ts';
import { saleGateForHerd } from './livestock-cohorts.ts';
import { feedSafetyAssay, isLotQuarantined } from './livestock-depth.ts';
import { herdQuarantined } from './livestock-disease.ts';
import {
  SPECIES_GROWTH_CURVES,
  weanedHeadPremiumCents,
  weanedSaleProductId,
  weightAtAgeKg,
} from './livestock-growth.ts';
import {
  CLINICAL_SICK_CODE,
  CLINICAL_SICK_REASON,
  COHORT_MARKET_WEIGHT_KG,
  isClinicallySick,
} from './livestock-health.ts';
import { arrivalStandstill } from './livestock-husbandry.ts';
import {
  activeMaterialVectorEpisode,
  certificateForHerd,
  isAvianFlockSpecies,
  MATERIAL_VECTOR_MARKER_FRESH_DAYS,
  materialVectorEpisodeOrdinal,
  movementEvasionFromHerd,
} from './livestock-movements.ts';
import { COPPER_DOSING_PER_HEAD_CAP } from './livestock-nutrition.ts';
import {
  insideControlZone,
  insideStandstillRadius,
} from './livestock-reportable.ts';
import { liveWeanedHead, weanedHerdNavCents } from './livestock-value.ts';
import { procedureSaleMultiplier } from './livestock-welfare.ts';
import type { FarmState, HerdState, InventoryLotState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** Movement ids whose standstill-evasion fine has already been posted. */
    readonly livestockEvasionFines?: Readonly<Record<string, true>>;
  }
}

declare module './state/herd-state.ts' {
  interface HerdState {
    readonly quarantineUntilDay?: number;
    readonly copperAttributionCapped?: boolean;
    /** Persisted clinical-sickness flag written by the health writer. */
    readonly clinicalSick?: boolean;
  }
}

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]

/** Stable result codes published by the authoritative livestock sale gate. */
export const LIVESTOCK_SALE_GATE_CODES = {
  OK: 'OK',
  CLINICAL_SICK: CLINICAL_SICK_CODE,
  STANDSTILL_BLOCK: 'STANDSTILL_BLOCK',
  CONTROL_ZONE_BLOCK: 'CONTROL_ZONE_BLOCK',
  QUARANTINE_BLOCK: 'QUARANTINE_BLOCK',
  WITHDRAWAL_BLOCKED: 'WITHDRAWAL_BLOCKED',
  WITHDRAWAL_ACTIVE: 'WITHDRAWAL_ACTIVE',
  COHORT_MIXED_WITHDRAWAL: 'COHORT_MIXED_WITHDRAWAL',
  TRACEABILITY_INCOMPLETE: 'TRACEABILITY_INCOMPLETE',
  DEADSTOCK_NOT_SALEABLE: 'DEADSTOCK_NOT_SALEABLE',
  WORKING_ANIMAL_NOT_SALEABLE: 'WORKING_ANIMAL_NOT_SALEABLE',
  CERTIFICATE_REQUIRED: 'CERTIFICATE_REQUIRED',
  IMMATURE_BATCH: 'IMMATURE_BATCH',
  ANIMAL_NOT_FOUND: 'ANIMAL_NOT_FOUND',
} as const;

/** Union of the codes the gate can publish. */
export type LivestockSaleGateCode =
  (typeof LIVESTOCK_SALE_GATE_CODES)[keyof typeof LIVESTOCK_SALE_GATE_CODES];

/** Maximum fine (cents) posted for an unreported movement that evaded a standstill. */
export const UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000;

/**
 * Published per-head attribution cap behind mixed-scope sale outcomes: at
 * most this many individual records are stamped per dose/operation, so larger
 * flocks keep a herd-level fallback and the gate reports the mixed state
 * (`WITHDRAWAL_ACTIVE` all-dosed vs `COHORT_MIXED_WITHDRAWAL`) instead of
 * silently covering the whole flock. Mirrors `ANIMAL_IDS_PER_OP_CAP`.
 */
export const ATTRIBUTION_CAP_HEAD = COPPER_DOSING_PER_HEAD_CAP;

/**
 * Minimum market age for a broiler batch, from the published 63-day grow-out
 * less the 14-day late-feed window. Purpose: close the sale gate on a day-5
 * chick batch without inventing a separate weight authority. Sync: the weight
 * leg uses the published COHORT_MARKET_WEIGHT_KG.broiler at 90%.
 */
export const BROILER_MIN_MARKET_DAYS = 49;
/** Days beyond market age after which continued feeding is flagged as waste. */
export const BROILER_LATE_SALE_AFTER_DAYS = 14;

/** Evasion marker carried from a movement permit into the sale gate. */
export interface LivestockMovementEvasion {
  readonly pathogen: string;
  /** Ledger row that recorded the evasion; makes the fine once-only. */
  readonly movementId?: string;
}

/** Resolvable tool that can clear each structural gate. */
export function livestockSaleEnablingTool(code: LivestockSaleGateCode): string {
  return (
    match(code)
      .with('CLINICAL_SICK', () => 'manage_livestock action:treat')
      .with(
        'STANDSTILL_BLOCK',
        'CONTROL_ZONE_BLOCK',
        'QUARANTINE_BLOCK',
        () => 'manage_livestock action:standstill_status',
      )
      .with('CERTIFICATE_REQUIRED', () => 'manage_livestock action:movement')
      // Deadstock has a catalogued disposal action; `depopulate` is not in the
      // action catalog, so naming it left the refusal without a reachable remedy.
      .with('DEADSTOCK_NOT_SALEABLE', () => 'husbandry_task action:dispose')
      .with(
        'WORKING_ANIMAL_NOT_SALEABLE',
        () => 'manage_predation action:assign_guardian',
      )
      .with('IMMATURE_BATCH', () => 'manage_livestock action:feed')
      .with('TRACEABILITY_INCOMPLETE', () => 'manage_livestock action:inspect')
      .otherwise(() => 'manage_livestock action:inspect')
  );
}

// @lat: [[finance-night#Night finance internals#Settlement trust boundaries]]
/**
 * One shared sale-pricing seam: every outlet prices a herd with the procedure
 * history the observation already publishes, so a complication docks and a
 * clean record earns the same bounded premium at every buyer.
 */
export function procedureAdjustedSaleCents(
  baseCentsPerHead: number,
  multiplier: number,
): number {
  if (!Number.isFinite(baseCentsPerHead) || baseCentsPerHead < 0) {
    throw new RangeError('base price must be finite and non-negative');
  }
  const factor = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  return Math.round(Math.max(0, baseCentsPerHead) * factor);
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
 * One residue/foreign-matter gate for every sale outlet. It delegates to the
 * across-lots aggregate so a contaminated second lot cannot hide behind a clean
 * first one; the seed/product/lot coordinate still prevents re-rolling on a
 * retry in another day or phase.
 */
export function livestockResidueTest(input: {
  readonly state: FarmState;
  readonly productId: string;
  readonly lots: readonly InventoryLotState[];
  readonly seed?: string;
}): ResidueTestResult {
  const aggregateWithdrawal = matchingWithdrawalActive(
    input.state.livestock,
    input.productId,
    input.state.clock.ticks,
  );
  const outcome = residueTestAcrossLots({
    seed: input.seed ?? 'farmbench',
    productId: input.productId,
    clock: input.state.clock,
    withdrawalActive: aggregateWithdrawal,
    lots: input.lots,
    withdrawalActiveForLot: (lot) => {
      const probe = lotWithdrawalProbe(
        input.state.livestock,
        lot,
        input.state.clock.ticks,
        input.state.inventory,
      );
      return probe.lineageComplete
        ? probe.withdrawalActive
        : aggregateWithdrawal;
    },
  });
  const failing = outcome.results.find((entry) => !entry.result.passed);
  return (
    failing?.result ??
    outcome.results[0]?.result ?? {
      tested: false,
      passed: true,
      reason: 'OK',
      riskPct: 0,
      fineCents: 0,
    }
  );
}

export interface LivestockLotWithdrawalBlock {
  readonly code: 'TRACEABILITY_INCOMPLETE' | 'WITHDRAWAL_ACTIVE';
  readonly lotIds: readonly string[];
  readonly enablingTool: string;
}

export function livestockLotWithdrawalBlock(
  state: FarmState,
  productId: string,
  lots: readonly InventoryLotState[],
): LivestockLotWithdrawalBlock | null {
  if (productId === 'honey_extracted') return null;
  const probes = lots
    .filter((lot) => lot.quantity > 0)
    .map((lot) => ({
      lot,
      probe: lotWithdrawalProbe(
        state.livestock,
        lot,
        state.clock.ticks,
        state.inventory,
      ),
    }));
  const untraceable = probes.filter((entry) => !entry.probe.lineageComplete);
  if (untraceable.length > 0) {
    return {
      code: 'TRACEABILITY_INCOMPLETE',
      lotIds: untraceable.map((entry) => entry.lot.id),
      enablingTool: livestockSaleEnablingTool('TRACEABILITY_INCOMPLETE'),
    };
  }
  const active = probes.filter((entry) => entry.probe.withdrawalActive);
  if (active.length > 0) {
    return {
      code: 'WITHDRAWAL_ACTIVE',
      lotIds: active.map((entry) => entry.lot.id),
      enablingTool: livestockSaleEnablingTool('WITHDRAWAL_ACTIVE'),
    };
  }
  return null;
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
  /** Live-animal outlets may sell an immature broiler at its current value. */
  readonly allowImmatureLiveSale?: boolean;
  /** Evasion marker returned by a movement permit (`permit.evasion`). */
  readonly evasion?: LivestockMovementEvasion | null;
  /** Miles from an infected premises; checked against the persisted standstill radius. */
  readonly distanceToInfectedPremisesMiles?: number;
}

/** Structured gate outcome returned to every sale outlet. */
export interface LivestockSaleGateResult {
  /** State after any deterministic evasion fine has been posted. */
  readonly state: FarmState;
  readonly allowed: boolean;
  readonly code: LivestockSaleGateCode;
  readonly reason: string;
  /** Persisted clinical-sickness flag mirrored for observation disclosure. */
  readonly clinicalSick: boolean;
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
  readonly weanedCalfProductId: string | null;
  /** NAV basis that readouts and sales both consume. */
  readonly navCents: number;
  /** Procedure-history multiplier applied at every sale outlet. */
  readonly procedureMultiplier: number;
  readonly pathogen: string | undefined;
  readonly evasionFineCents: number;
  readonly evasionFinePosted: boolean;
  readonly attributionCapped: boolean;
  /** Published per-head attribution cap (100) behind mixed-scope outcomes. */
  readonly attributionCapHead: number;
  /** Prerequisites still missing for an immature broiler batch. */
  readonly maturityDaysRemaining?: number;
  readonly maturityWeightKgRemaining?: number;
  /** True when a mature batch was held past its market window. */
  readonly lateSaleFeedWaste?: boolean;
}

/** Stable ledger marker binding one standstill-evasion fine to its movement. */
export function livestockEvasionFineOnceKey(movementId: string): string {
  if (movementId.length === 0) {
    throw new RangeError('evasion movement id must not be empty');
  }
  return `settlement:livestock-evasion-fine:${movementId}`;
}

/**
 * Posts the bounded deterministic fine for an unreported standstill evasion.
 * The ledger once-key is authoritative; the persisted movement map is kept in
 * sync as an observation field for notices and readouts.
 */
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
  const movementId = evasion.movementId;
  const onceKey =
    movementId === undefined
      ? undefined
      : livestockEvasionFineOnceKey(movementId);
  const marked =
    movementId !== undefined &&
    state.extendedSystems?.livestockEvasionFines?.[movementId] === true;
  const ledgerMarked =
    onceKey !== undefined && hasLedgerOnceKey(state.ledger, onceKey);
  if (marked || ledgerMarked) {
    // The journal already settled this fine: heal a dropped observation map
    // instead of re-posting.
    return {
      state:
        ledgerMarked && !marked && movementId !== undefined
          ? {
              ...state,
              extendedSystems: {
                ...state.extendedSystems,
                livestockEvasionFines: {
                  ...(state.extendedSystems?.livestockEvasionFines ?? {}),
                  [movementId]: true as const,
                },
              },
            }
          : state,
      fineCents: 0,
      posted: false,
    };
  }
  const fineCents = UNREPORTED_MOVEMENT_EVASION_FINE_CENTS;
  if (!Number.isSafeInteger(fineCents) || fineCents <= 0) {
    return { state, fineCents: 0, posted: false };
  }
  const paidCents = Math.min(fineCents, Math.max(0, state.finance.cashCents));
  const entries: LedgerEntry[] = [
    { accountId: 'fines', direction: 'debit', amountCents: fineCents },
    ...(paidCents > 0
      ? [
          {
            accountId: 'cash' as const,
            direction: 'credit' as const,
            amountCents: paidCents,
          },
        ]
      : []),
    ...(fineCents - paidCents > 0
      ? [
          {
            accountId: 'accounts_payable' as const,
            direction: 'credit' as const,
            amountCents: fineCents - paidCents,
          },
        ]
      : []),
  ];
  const memo = `Unreported movement fine (${evasion.pathogen})`;
  const settlement =
    onceKey === undefined
      ? {
          ledger: postLedgerEntry(state.ledger, state.clock, memo, entries),
          posted: true,
        }
      : postOnceKeyedLedgerEntry(
          state.ledger,
          state.clock,
          memo,
          entries,
          onceKey,
        );
  if (!settlement.posted) {
    return { state, fineCents: 0, posted: false };
  }
  const ledger = settlement.ledger;
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ...(movementId === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              livestockEvasionFines: {
                ...(state.extendedSystems?.livestockEvasionFines ?? {}),
                [movementId]: true as const,
              },
            },
          }),
    },
    fineCents,
    posted: true,
  };
}

function persistedZoneDistanceMiles(
  herd: HerdState,
  source: HerdState | undefined,
): number | undefined {
  if (source === undefined) return undefined;
  if (herd.id === source.id) return 0;
  const sourcePremises = source.premisesId ?? `PREM-${source.id}`;
  const herdPremises = herd.premisesId ?? `PREM-${herd.id}`;
  if (herdPremises === sourcePremises) return 0;
  if ((herd.movements ?? []).some((row) => row.premisesId === sourcePremises)) {
    return 0;
  }
  return undefined;
}

/**
 * A species with neither a catalogued cull product nor a default cull price
 * has no saleable live or carcass outlet; live sale, cull and auction must
 * refuse it instead of paying zero or book value (GD-10/GD-16).
 */
export function workingAnimalNotSaleable(speciesId: string): boolean {
  return (
    CULL_PRODUCT_BY_SPECIES[speciesId] === undefined &&
    DEFAULT_CULL_PRICE_CENTS_PER_KG[speciesId] === undefined
  );
}

// @lat: [[tool-plumbing#Tool plumbing#Livestock sales and processing]]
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
    attributionCapped: herd.copperAttributionCapped === true,
    attributionCapHead: ATTRIBUTION_CAP_HEAD,
    clinicalSick: isClinicallySick(herd),
    withdrawalTicksRemaining: 0,
    blockingTreatmentId: null,
    blockedIds: [] as readonly string[],
    certificateId: null as string | null,
    weanedHead: liveWeanedHead(herd),
    weanedHeadPremiumCents: weanedHeadPremiumCents(
      herd.speciesId,
      liveWeanedHead(herd),
    ),
    weanedCalfProductId: weanedSaleProductId(herd.speciesId),
    navCents: weanedHerdNavCents(herd),
    procedureMultiplier: procedureSaleMultiplier(
      herd.procedures,
      state.clock.day,
    ),
    pathogen: herd.disease?.pathogen,
    enablingTool: '' as string,
  };

  // Clinical sickness is a hard refusal read only from the persisted flag.
  // Checked first so no caller health/grade label can clear it and no outlet
  // can remove cash or head (the evasion fine is posted only at the end).
  if (isClinicallySick(herd)) {
    return {
      ...base,
      allowed: false,
      code: CLINICAL_SICK_CODE,
      reason: `herd ${herd.id}: ${CLINICAL_SICK_REASON}`,
      enablingTool: livestockSaleEnablingTool(CLINICAL_SICK_CODE),
      daysRemaining: 0,
    };
  }

  // A working animal with no cull product has no lawful cash outlet: selling
  // or culling it would clear the head at zero proceeds and auctioning it would
  // price it off book value (GD-10/GD-16). Refuse before any head or cash write.
  if (workingAnimalNotSaleable(herd.speciesId)) {
    return {
      ...base,
      allowed: false,
      code: 'WORKING_ANIMAL_NOT_SALEABLE',
      reason: `herd ${herd.id}: ${herd.speciesId} is a working animal with no saleable cull product`,
      enablingTool: livestockSaleEnablingTool('WORKING_ANIMAL_NOT_SALEABLE'),
      daysRemaining: 0,
    };
  }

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
  if (
    Number.isSafeInteger(herd.quarantineUntilDay) &&
    (herd.quarantineUntilDay as number) > ordinal
  ) {
    return {
      ...base,
      allowed: false,
      code: 'QUARANTINE_BLOCK',
      reason: `herd ${herd.id} is in bought-in quarantine until day ${herd.quarantineUntilDay}`,
      enablingTool: livestockSaleEnablingTool('QUARANTINE_BLOCK'),
      daysRemaining: (herd.quarantineUntilDay as number) - ordinal,
    };
  }
  // X-A11/X-A12: equipment/material-vector truth migrates with the herd. A
  // confirmed farm-level episode blocks like a quarantine; a fresh pending
  // tick marker blocks until the episode lands or ages out (freshness window).
  const materialEpisode = activeMaterialVectorEpisode(state, herd.id, ordinal);
  if (materialEpisode !== null) {
    return {
      ...base,
      allowed: false,
      code: 'QUARANTINE_BLOCK',
      reason:
        `herd ${herd.id} fed from contaminated lot ` +
        `${materialEpisode.materialLotId ?? 'unknown'} ` +
        `(${materialEpisode.pathogen ?? 'enteric'}): material-vector ` +
        `episode ${materialEpisode.id} pending clearance`,
      enablingTool: livestockSaleEnablingTool('QUARANTINE_BLOCK'),
      daysRemaining: 0,
    };
  }
  const pendingMarker = (herd.materialVectorEpisodeIds ?? []).find((id) => {
    const markerOrdinal = materialVectorEpisodeOrdinal(id);
    return (
      markerOrdinal !== null &&
      ordinal - markerOrdinal >= 0 &&
      ordinal - markerOrdinal <= MATERIAL_VECTOR_MARKER_FRESH_DAYS
    );
  });
  if (pendingMarker !== undefined) {
    return {
      ...base,
      allowed: false,
      code: 'QUARANTINE_BLOCK',
      reason:
        `herd ${herd.id} has a pending material-vector exposure ` +
        `(${pendingMarker}): sale blocked until the episode is confirmed ` +
        'or clears',
      enablingTool: livestockSaleEnablingTool('QUARANTINE_BLOCK'),
      daysRemaining: 0,
    };
  }
  const activeZone =
    herd.disease?.controlZoneMiles !== undefined &&
    (herd.disease.daysRemaining ?? 0) > 0
      ? herd
      : state.livestock.find(
          (candidate) =>
            candidate.disease?.pathogen === 'high_path_ai' &&
            candidate.disease.controlZoneMiles !== undefined &&
            (candidate.disease.daysRemaining ?? 0) > 0,
        );
  const radiusSource = activeZone ?? herd;
  const distanceMiles =
    input.distanceToInfectedPremisesMiles ??
    persistedZoneDistanceMiles(herd, activeZone);
  if (
    distanceMiles !== undefined &&
    insideStandstillRadius(radiusSource, distanceMiles)
  ) {
    return {
      ...base,
      allowed: false,
      code: 'STANDSTILL_BLOCK',
      reason: `premises ${distanceMiles} miles away is inside the ${radiusSource.disease?.standstillRadiusMiles}-mile standstill radius`,
      enablingTool: livestockSaleEnablingTool('STANDSTILL_BLOCK'),
      daysRemaining: radiusSource.disease?.daysRemaining ?? 0,
    };
  }
  if (
    distanceMiles !== undefined &&
    insideControlZone(radiusSource, distanceMiles)
  ) {
    return {
      ...base,
      allowed: false,
      code: 'CONTROL_ZONE_BLOCK',
      reason: `premises ${distanceMiles} miles away is inside the ${radiusSource.disease?.controlZoneMiles}-mile HPAI control zone`,
      enablingTool: livestockSaleEnablingTool('CONTROL_ZONE_BLOCK'),
      daysRemaining: radiusSource.disease?.daysRemaining ?? 0,
    };
  }
  // A zone outlives the herd that created it: the farm-level record is read
  // even after the infected flock is depopulated.
  const farmZone = (state.extendedSystems?.diseaseControlZones ?? []).find(
    (zone) => zone.daysRemaining > 0,
  );
  if (distanceMiles !== undefined && farmZone !== undefined) {
    if (
      farmZone.standstillRadiusMiles !== undefined &&
      distanceMiles < farmZone.standstillRadiusMiles
    ) {
      return {
        ...base,
        allowed: false,
        code: 'STANDSTILL_BLOCK',
        reason: `premises ${distanceMiles} miles away is inside the ${farmZone.standstillRadiusMiles}-mile standstill radius`,
        enablingTool: livestockSaleEnablingTool('STANDSTILL_BLOCK'),
        daysRemaining: farmZone.daysRemaining,
      };
    }
    if (
      farmZone.controlZoneMiles !== undefined &&
      distanceMiles < farmZone.controlZoneMiles
    ) {
      return {
        ...base,
        allowed: false,
        code: 'CONTROL_ZONE_BLOCK',
        reason: `premises ${distanceMiles} miles away is inside the ${farmZone.controlZoneMiles}-mile HPAI control zone`,
        enablingTool: livestockSaleEnablingTool('CONTROL_ZONE_BLOCK'),
        daysRemaining: farmZone.daysRemaining,
      };
    }
  }
  if (
    distanceMiles === undefined &&
    (activeZone !== undefined || farmZone !== undefined) &&
    isAvianFlockSpecies(herd.speciesId)
  ) {
    return {
      ...base,
      allowed: false,
      code: 'CONTROL_ZONE_BLOCK',
      reason: `herd ${herd.id} is a poultry flock in a reported HPAI control zone and premises distance cannot be resolved`,
      enablingTool: livestockSaleEnablingTool('CONTROL_ZONE_BLOCK'),
      daysRemaining:
        activeZone?.disease?.daysRemaining ?? farmZone?.daysRemaining ?? 0,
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

  const deadIds = (herd.individuals ?? [])
    .filter(
      (animal) =>
        (animal.status === 'dead' || animal.healthStatus === 'dead') &&
        (animalIds === undefined || animalIds.includes(animal.id)),
    )
    .map((animal) => animal.id);
  if (deadIds.length > 0) {
    return {
      ...base,
      allowed: false,
      code: 'DEADSTOCK_NOT_SALEABLE',
      reason: `herd ${herd.id} has dead stock that must be disposed of, not sold`,
      enablingTool: livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE'),
      daysRemaining: 0,
      blockedIds: deadIds,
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

  // Maturity is checked last so standstill, quarantine, withdrawal and
  // certificate remain authoritative: an immature but quarantined batch is
  // still refused with the quarantine code, never an override path.
  let maturity: {
    readonly daysRemaining: number;
    readonly weightKgRemaining: number;
    readonly late: boolean;
  } | null = null;
  if (herd.speciesId === 'broiler' && input.allowImmatureLiveSale !== true) {
    const marketWeightKg = COHORT_MARKET_WEIGHT_KG['broiler'] ?? 0;
    // Unweighed young stock must not default to market weight: age is the
    // persisted truth and the growth curve supplies the weight at that age.
    const ageDays = herd.daysSinceBirth ?? 0;
    const weightKg = herd.avgWeightKg ?? weightAtAgeKg('broiler', ageDays);
    const daysRemaining = Math.max(0, BROILER_MIN_MARKET_DAYS - ageDays);
    const weightKgRemaining = Math.max(
      0,
      Math.round((marketWeightKg * 0.9 - weightKg) * 100) / 100,
    );
    if (daysRemaining > 0 || weightKgRemaining > 0) {
      return {
        ...base,
        allowed: false,
        code: 'IMMATURE_BATCH',
        reason: `herd ${herd.id} is immature: ${daysRemaining} day(s) and ${weightKgRemaining} kg/head to market`,
        enablingTool: livestockSaleEnablingTool('IMMATURE_BATCH'),
        daysRemaining,
        maturityDaysRemaining: daysRemaining,
        maturityWeightKgRemaining: weightKgRemaining,
      };
    }
    maturity = {
      daysRemaining: 0,
      weightKgRemaining: 0,
      late:
        ageDays >
        (SPECIES_GROWTH_CURVES['broiler']?.daysToMarket ?? 63) +
          BROILER_LATE_SALE_AFTER_DAYS,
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
    ...(maturity === null ? {} : { lateSaleFeedWaste: maturity.late }),
  };
}
