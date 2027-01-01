/**
 * Behind-the-machine verification: dig, coverage and loss checks from machine
 * condition, the original order's settings and operator skill. No parallel engine
 * and no seeded noise: a precise setup passes, a vague one is caught early.
 */

import { match } from 'ts-pattern';
import {
  CALIBRATION_KINDS,
  type CalibrationKind,
  calibrationOverdue,
} from './calibration.ts';
import { chainAuditReport } from './chain-audit.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { certificateForHerd } from './livestock-movements.ts';
import { dayOrdinal } from './machinery.ts';
import {
  agentLoggedWorkOrderIdsFor,
  loggedActionsFor,
  operationsLogCoverage,
} from './operations-log.ts';
import type {
  WorkOrderEffectData,
  WorkOrderOperation,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  COMBINE_BOUNDS,
  SPRAYER_BOUNDS,
  type VerifyCheckKind,
} from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Chain audit and verification]]
/**
 * Operation each check kind verifies behind. Standalone audits (feed_audit,
 * calibration_check) name no field operation; chunks own their evaluation.
 */
export const VERIFY_CHECK_OPERATIONS: Readonly<
  Partial<Record<VerifyCheckKind, WorkOrderOperation>>
> = {
  dig_check: 'plant',
  coverage_check: 'spray',
  loss_check: 'harvest',
  stand_count: 'plant',
  spray_card: 'spray',
  bin_probe: 'harvest',
};

/** Calibration regime behind a check, or null for standalone audits. */
export function calibrationKindForCheck(
  checkKind: VerifyCheckKind,
): CalibrationKind | null {
  if (checkKind === 'dig_check' || checkKind === 'stand_count') {
    return 'planter';
  }
  if (checkKind === 'coverage_check' || checkKind === 'spray_card') {
    return 'sprayer';
  }
  if (checkKind === 'loss_check' || checkKind === 'bin_probe') {
    return 'combine';
  }
  return null;
}

/**
 * State-derived calibration overdue flag for one machine and check kind.
 * A `calibration_check` samples every published regime recorded on the
 * machine; the field checks sample their own regime. Machines outside the
 * calibration regime (no `calibrationDays` rows) stay neutral.
 */
export function calibrationOverdueForMachine(
  machine:
    | { readonly calibrationDays?: Readonly<Record<string, number>> }
    | undefined,
  checkKind: VerifyCheckKind,
  currentOrdinal: number,
): boolean | undefined {
  if (machine?.calibrationDays === undefined) return undefined;
  const record = machine.calibrationDays;
  if (checkKind === 'calibration_check') {
    const kinds = Object.keys(record).filter((kind): kind is CalibrationKind =>
      (CALIBRATION_KINDS as readonly string[]).includes(kind),
    );
    if (kinds.length === 0) return undefined;
    return kinds.some((kind) =>
      calibrationOverdue(kind, record[kind], currentOrdinal),
    );
  }
  const kind = calibrationKindForCheck(checkKind);
  if (kind === null) return undefined;
  return calibrationOverdue(kind, record[kind], currentOrdinal);
}

/** Default check kind for an operation, or null when it has no behind check. */
export function checkKindForOperation(
  operation: WorkOrderOperation,
): VerifyCheckKind | null {
  if (operation === 'plant') return 'dig_check';
  if (operation === 'spray') return 'coverage_check';
  if (operation === 'harvest') return 'loss_check';
  return null;
}

/** Operations-log action that a behind-the-machine check expects to find. */
function recordActionForCheck(checkKind: VerifyCheckKind): string | null {
  if (checkKind === 'dig_check') return 'plant';
  if (checkKind === 'coverage_check') return 'spray';
  if (checkKind === 'loss_check') return 'harvest';
  return null;
}

// @lat: [[scheduler#Work scheduling#Scheduler verification and missing-record pricing]]
/** One verification finding with machine-readable reasons and rework cost. */
export interface VerificationOutcome {
  readonly finding: 'PASS' | 'ISSUE_FOUND';
  readonly reasons: readonly string[];
  /** Worker hours needed to correct the setup (0 when the check passes). */
  readonly reworkHours: number;
  /** Marks a follow-up whose rework was completed before the recheck. */
  readonly reworkComplete?: boolean;
  /** True when this execution booked a once-per-year downstream charge. */
  readonly penaltyCharged?: boolean;
}

/** Minimum machine condition for a check to pass without a finding. */
export const VERIFY_MIN_CONDITION = 50;
/** Planter skill floor for a clean dig check. */
export const DIG_MIN_SKILL = 0.5;

/**
 * Agent-measured context for standalone audits. Feed audits name no field
 * operation, so the agent reports the ration it counted; bin probes carry
 * the metered grain moisture. labour consumes these readings here instead
 * of building a parallel verification engine.
 */
export interface VerifyAuditReadings {
  /** Ration components counted at the bunk (feed_audit). */
  readonly rationComponentsFed?: number | undefined;
  /** Ration components the spec expects (feed_audit). */
  readonly rationComponentsExpected?: number | undefined;
  /** Metered grain moisture in percent (bin_probe). */
  readonly grainMoisturePct?: number | undefined;
  /** True when more than one same-crop lot could match and none was linked. */
  readonly ambiguousMoistureLot?: boolean | undefined;
}

/** Grain moisture above which a bin probe flags stored grain at risk. */
export const BIN_PROBE_MOISTURE_LIMIT_PCT = 15;

/** Ration shortfall that counts as an incomplete feeding (components). */
export const FEED_AUDIT_SHORTFALL_COMPONENTS = 1;

/**
 * Standalone readings come from persisted inventory and ration records, never
 * from the caller: a wet lot or a short ration cannot be reported away.
 */
export function verificationReadingsForOrder(
  state: FarmState,
  checkKind: VerifyCheckKind,
  order: WorkOrderState | undefined,
): VerifyAuditReadings {
  if (checkKind === 'bin_probe') {
    const cropId =
      order?.effectData?.kind === 'harvest_crop'
        ? order.effectData.cropId
        : undefined;
    const candidates = state.inventory.filter(
      (candidate) =>
        (cropId === undefined || candidate.productId === cropId) &&
        typeof candidate.moisturePct === 'number',
    );
    // Bind the reading to the inspected harvest: the lot the order produced,
    // else a lot tied to the order's field, else a single unambiguous lot.
    // Two same-crop lots with no field link fail closed so a dry lot elsewhere
    // can never answer for the inspected harvest.
    const ownLot =
      order === undefined
        ? undefined
        : candidates.find((candidate) => candidate.id === `L-${order.id}`);
    const fieldLots =
      order?.fieldId === undefined || order.fieldId.length === 0
        ? []
        : candidates.filter((candidate) => candidate.fieldId === order.fieldId);
    let lot = ownLot ?? fieldLots[0];
    if (lot === undefined) {
      if (candidates.length === 1) {
        const single = candidates[0];
        if (
          single !== undefined &&
          (single.fieldId === undefined ||
            order?.fieldId === undefined ||
            single.fieldId === order.fieldId)
        ) {
          lot = single;
        }
      } else if (candidates.length > 1) {
        return { ambiguousMoistureLot: true };
      }
    }
    const moisture = lot?.moisturePct;
    return typeof moisture === 'number' && Number.isFinite(moisture)
      ? { grainMoisturePct: moisture }
      : {};
  }
  if (checkKind === 'feed_audit') {
    const herd = state.livestock.find(
      (candidate: (typeof state.livestock)[number]) =>
        candidate.feedLot?.components !== undefined ||
        candidate.feedLot?.rationId !== undefined,
    );
    const components = herd?.feedLot?.components;
    const spec =
      state.rationSpecs?.find(
        (candidate) => candidate.rationId === herd?.feedLot?.rationId,
      ) ?? state.rationSpecs?.[0];
    const expected = spec?.components?.length;
    return {
      ...(components === undefined
        ? {}
        : { rationComponentsFed: components.length }),
      ...(expected === undefined ? {} : { rationComponentsExpected: expected }),
    };
  }
  return {};
}

/**
 * Grades the work's own resources: `completeWorkOrder` releases the live
 * bindings into `lastMachineId`/`lastOperatorId`, so a completed order is
 * graded against the machine and operator that did the work, never the
 * inspector who booked the check.
 */
export function verificationResourcesForOrder(
  state: FarmState,
  checkKind: VerifyCheckKind,
  order: WorkOrderState | undefined,
): {
  readonly machineCondition?: number;
  readonly workerSkill?: number;
  readonly calibrationOverdue?: boolean;
} {
  const orderMachineId = order?.machineId ?? order?.lastMachineId ?? null;
  const machine =
    orderMachineId === null || orderMachineId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === orderMachineId,
        );
  const operatorId = order?.operatorId ?? order?.lastOperatorId ?? undefined;
  const workerSkill =
    operatorId === undefined
      ? undefined
      : operatorId === 'W-owner'
        ? 1.5
        : state.labour?.workers.find(
            (worker) => worker.id === operatorId && worker.employed,
          )?.skill;
  const calibrationKind = calibrationKindForCheck(checkKind);
  const lastCalibrated =
    calibrationKind === null
      ? undefined
      : machine?.calibrationDays?.[calibrationKind];
  return {
    ...(machine === undefined ? {} : { machineCondition: machine.condition }),
    ...(workerSkill === undefined ? {} : { workerSkill }),
    ...(calibrationKind === null ||
    machine === undefined ||
    lastCalibrated === undefined
      ? {}
      : {
          calibrationOverdue: calibrationOverdue(
            calibrationKind,
            lastCalibrated,
            dayOrdinal(state.clock.yearIndex, state.clock.day),
          ),
        }),
  };
}

/** State-derived evidence for one check: no caller-supplied action labels. */
export function verificationEvidenceForState(
  state: FarmState,
  checkKind: VerifyCheckKind,
  order?: WorkOrderState | undefined,
): {
  readonly loggedActions: readonly string[];
  readonly loggedWorkOrderIds: readonly string[];
  readonly workOrderId: string | undefined;
  readonly effectData: WorkOrderEffectData | undefined;
  readonly workerSkill: number | undefined;
  readonly auditReadings: VerifyAuditReadings;
} {
  const operation = VERIFY_CHECK_OPERATIONS[checkKind];
  const matching =
    order ??
    [...state.workOrders]
      .reverse()
      .find(
        (candidate) =>
          candidate.status === 'complete' &&
          (operation === undefined || candidate.operation === operation),
      );
  return {
    loggedActions: loggedActionsFor(state),
    loggedWorkOrderIds: agentLoggedWorkOrderIdsFor(
      state,
      recordActionForCheck(checkKind) ?? undefined,
    ),
    workOrderId: matching?.id,
    effectData: matching?.effectData,
    workerSkill:
      matching?.operatorId === 'W-owner' ||
      matching?.lastOperatorId === 'W-owner'
        ? 1.5
        : state.labour?.workers.find(
            (worker) =>
              worker.id === (matching?.operatorId ?? matching?.lastOperatorId),
          )?.skill,
    auditReadings: verificationReadingsForOrder(state, checkKind, matching),
  };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Records and logbooks]]
/**
 * Evaluates one behind-the-machine check against the order's settings, machine
 * condition and operator skill; an overdue calibration is itself a finding. Every
 * seam kind evaluates here, so each finding maps to a priced response.
 */
export function evaluateVerificationCheck(input: {
  readonly checkKind: VerifyCheckKind;
  readonly machineCondition: number;
  readonly effectData?: WorkOrderEffectData | undefined;
  readonly workerSkill?: number | undefined;
  readonly calibrationOverdue?: boolean | undefined;
  readonly auditReadings?: VerifyAuditReadings | undefined;
  /** Filed operations-log actions; when supplied, a missing check record is a finding. */
  readonly loggedActions?: readonly string[] | undefined;
  /** When supplied, missing evidence is derived from state instead of caller claims. */
  readonly state?: FarmState | undefined;
  readonly workOrderId?: string | undefined;
}): VerificationOutcome {
  const reasons: string[] = [];
  const derived =
    input.state === undefined
      ? undefined
      : verificationEvidenceForState(
          input.state,
          input.checkKind,
          input.workOrderId === undefined
            ? undefined
            : input.state.workOrders.find(
                (candidate) => candidate.id === input.workOrderId,
              ),
        );
  const auditReadings = input.auditReadings ?? derived?.auditReadings;
  const loggedActions = input.loggedActions ?? derived?.loggedActions ?? [];
  const effectData = input.effectData ?? derived?.effectData;
  const workerSkill = input.workerSkill ?? derived?.workerSkill;
  const condition = input.machineCondition;
  if (!Number.isFinite(condition) || condition < 0 || condition > 100) {
    throw new RangeError('machine condition must be within [0, 100]');
  }
  if (condition < VERIFY_MIN_CONDITION) {
    reasons.push(`worn_machine:${Math.round(condition)}`);
  }
  if (input.calibrationOverdue === true) {
    const finding = calibrationFindingForCheck(input.checkKind);
    if (finding !== null) reasons.push(finding);
  }
  const requiredRecord = recordActionForCheck(input.checkKind);
  if (requiredRecord !== null) {
    const boundRecorded =
      derived !== undefined &&
      derived.workOrderId !== undefined &&
      derived.loggedWorkOrderIds.includes(derived.workOrderId);
    const claimedRecorded =
      input.state === undefined && loggedActions.includes(requiredRecord);
    if (!boundRecorded && !claimedRecorded) {
      reasons.push(`missing_record:${requiredRecord}`);
    }
  }
  const effect = effectData;
  match(input.checkKind)
    .with('stand_count', () => {
      if (effect?.kind !== 'plant_crop') {
        reasons.push('no_planting_record');
        return;
      }
      // A stand count reads emergence against what the planter was told to
      // do: missing depth, missing population target, a plate/meter naming
      // the wrong crop, or an unverified tender all read as a poor stand.
      if (effect.planterDepthIn === undefined) {
        reasons.push('no_depth_set');
      }
      if (effect.targetPopulationPerAcre === undefined) {
        reasons.push('no_stand_target');
      }
      if (
        effect.seedPlateId !== undefined &&
        effect.seedPlateId.length > 0 &&
        !plateTokenMatchesCrop(effect.cropId, effect.seedPlateId)
      ) {
        reasons.push('plate_mismatch');
      }
      if (
        effect.meterSetting !== undefined &&
        effect.meterSetting.length > 0 &&
        !plateTokenMatchesCrop(effect.cropId, effect.meterSetting)
      ) {
        reasons.push('meter_mismatch');
      }
      if (effect.tenderCleanoutVerified === false) {
        reasons.push('tender_not_verified');
      }
      if ((workerSkill ?? 1) < DIG_MIN_SKILL) {
        reasons.push('low_skill_setup');
      }
      return;
    })
    .with('spray_card', () => {
      if (effect?.kind !== 'spray_field') {
        reasons.push('no_spray_record');
        return;
      }
      // A spray card reads the pass the ticket ordered: nozzle, pressure,
      // boom height and carrier must all sit inside the sprayer bounds or
      // the card shows streaks and the drift record follows.
      if (effect.nozzleId === undefined || effect.nozzleId.length === 0) {
        reasons.push('no_nozzle_set');
      }
      if (
        effect.pressurePsi === undefined ||
        effect.pressurePsi < SPRAYER_BOUNDS.minPressurePsi ||
        effect.pressurePsi > SPRAYER_BOUNDS.maxPressurePsi
      ) {
        reasons.push('pressure_out_of_range');
      }
      if (
        effect.boomHeightM !== undefined &&
        (effect.boomHeightM < SPRAYER_BOUNDS.minBoomHeightM ||
          effect.boomHeightM > SPRAYER_BOUNDS.maxBoomHeightM)
      ) {
        reasons.push('boom_out_of_range');
      }
      if (
        effect.waterVolumeLPerAc !== undefined &&
        (effect.waterVolumeLPerAc < SPRAYER_BOUNDS.minWaterVolumeLPerAc ||
          effect.waterVolumeLPerAc > SPRAYER_BOUNDS.maxWaterVolumeLPerAc)
      ) {
        reasons.push('carrier_out_of_range');
      }
      return;
    })
    .with('feed_audit', () => {
      // A feed audit counts what is in the bunk against the spec: fewer
      // components than the ration calls for is an incomplete feeding and
      // the ration correction follows. No field operation is named.
      const readings = auditReadings;
      if (
        readings?.rationComponentsExpected !== undefined &&
        readings?.rationComponentsFed !== undefined
      ) {
        if (
          !Number.isFinite(readings.rationComponentsFed) ||
          !Number.isFinite(readings.rationComponentsExpected) ||
          readings.rationComponentsFed < 0 ||
          readings.rationComponentsExpected <= 0
        ) {
          reasons.push('bad_ration_count');
        } else if (
          readings.rationComponentsExpected - readings.rationComponentsFed >=
          FEED_AUDIT_SHORTFALL_COMPONENTS
        ) {
          reasons.push('incomplete_ration');
        }
      } else {
        reasons.push('NO_RATION_RECORD');
      }
      if ((workerSkill ?? 1) < DIG_MIN_SKILL) {
        reasons.push('low_skill_feeding');
      }
      return;
    })
    .with('bin_probe', () => {
      if (effect?.kind !== 'harvest_crop') {
        reasons.push('no_harvest_record');
        return;
      }
      // A bin probe reads the stored grain the combine put up: missing
      // combine settings mean the sample cannot be trusted, and wet grain
      // on the meter means the spoilage response follows.
      const outOfRange =
        (effect.cylinderConcaveMm !== undefined &&
          (effect.cylinderConcaveMm < COMBINE_BOUNDS.minCylinderConcaveMm ||
            effect.cylinderConcaveMm > COMBINE_BOUNDS.maxCylinderConcaveMm)) ||
        (effect.fanRpm !== undefined &&
          (effect.fanRpm < COMBINE_BOUNDS.minFanRpm ||
            effect.fanRpm > COMBINE_BOUNDS.maxFanRpm)) ||
        (effect.groundSpeedKph !== undefined &&
          (effect.groundSpeedKph < COMBINE_BOUNDS.minGroundSpeedKph ||
            effect.groundSpeedKph > COMBINE_BOUNDS.maxGroundSpeedKph));
      if (outOfRange) {
        reasons.push('combine_out_of_range');
      }
      if (
        effect.cylinderConcaveMm === undefined &&
        effect.fanRpm === undefined &&
        effect.groundSpeedKph === undefined
      ) {
        reasons.push('no_combine_settings');
      }
      const moisture = auditReadings?.grainMoisturePct;
      if (moisture === undefined) {
        reasons.push(
          auditReadings?.ambiguousMoistureLot === true
            ? 'AMBIGUOUS_MOISTURE_LOT'
            : 'NO_MOISTURE_READING',
        );
      } else if (!Number.isFinite(moisture) || moisture < 0 || moisture > 100) {
        reasons.push('bad_moisture_reading');
      } else if (moisture > BIN_PROBE_MOISTURE_LIMIT_PCT) {
        reasons.push('high_moisture_storage');
      }
      return;
    })
    .with('calibration_check', () => {
      // A calibration check names no field operation: the finding is the
      // overdue routine itself, caught here instead of at season's end.
      // Machines outside the calibration regime carry no debit and pass.
      if (input.calibrationOverdue === true) {
        reasons.push('calibration_overdue');
      }
      return;
    })
    .with('dig_check', () => {
      if (effect?.kind !== 'plant_crop') {
        reasons.push('no_planting_record');
        return;
      }
      if (effect.planterDepthIn === undefined) {
        reasons.push('no_depth_set');
      }
      if (
        effect.downForcePsi !== undefined &&
        (!Number.isFinite(effect.downForcePsi) || effect.downForcePsi <= 0)
      ) {
        reasons.push('bad_down_force');
      } else if (
        effect.downForcePsi !== undefined &&
        (effect.downForcePsi < 40 || effect.downForcePsi > 150)
      ) {
        // out-of-band down-force sidewalls wet slots or leaves
        // seed on top in hard ground — the dig finds it first.
        reasons.push('down_force_out_of_band');
      }
      // a plate/meter naming a different crop singulates badly
      // and an unverified tender contaminates the first acres — both are
      // visible in the first-pass dig. Missing setup stays neutral free will.
      if (
        effect.seedPlateId !== undefined &&
        effect.seedPlateId.length > 0 &&
        !plateTokenMatchesCrop(effect.cropId, effect.seedPlateId)
      ) {
        reasons.push('plate_mismatch');
      }
      if (
        effect.meterSetting !== undefined &&
        effect.meterSetting.length > 0 &&
        !plateTokenMatchesCrop(effect.cropId, effect.meterSetting)
      ) {
        reasons.push('meter_mismatch');
      }
      if (effect.tenderCleanoutVerified === false) {
        reasons.push('tender_not_verified');
      }
      if ((workerSkill ?? 1) < DIG_MIN_SKILL) {
        reasons.push('low_skill_setup');
      }
      return;
    })
    .with('coverage_check', () => {
      if (effect?.kind !== 'spray_field') {
        reasons.push('no_spray_record');
        return;
      }
      if (effect.nozzleId === undefined || effect.nozzleId.length === 0) {
        reasons.push('no_nozzle_set');
      }
      if (
        effect.pressurePsi === undefined ||
        effect.pressurePsi < SPRAYER_BOUNDS.minPressurePsi ||
        effect.pressurePsi > SPRAYER_BOUNDS.maxPressurePsi
      ) {
        reasons.push('pressure_out_of_range');
      }
      if (
        effect.boomHeightM !== undefined &&
        (effect.boomHeightM < SPRAYER_BOUNDS.minBoomHeightM ||
          effect.boomHeightM > SPRAYER_BOUNDS.maxBoomHeightM)
      ) {
        reasons.push('boom_out_of_range');
      }
      if (
        effect.waterVolumeLPerAc !== undefined &&
        (effect.waterVolumeLPerAc < SPRAYER_BOUNDS.minWaterVolumeLPerAc ||
          effect.waterVolumeLPerAc > SPRAYER_BOUNDS.maxWaterVolumeLPerAc)
      ) {
        reasons.push('carrier_out_of_range');
      }
      return;
    })
    .with('loss_check', () => {
      if (effect?.kind !== 'harvest_crop') {
        reasons.push('no_harvest_record');
        return;
      }
      const outOfRange =
        (effect.cylinderConcaveMm !== undefined &&
          (effect.cylinderConcaveMm < COMBINE_BOUNDS.minCylinderConcaveMm ||
            effect.cylinderConcaveMm > COMBINE_BOUNDS.maxCylinderConcaveMm)) ||
        (effect.fanRpm !== undefined &&
          (effect.fanRpm < COMBINE_BOUNDS.minFanRpm ||
            effect.fanRpm > COMBINE_BOUNDS.maxFanRpm)) ||
        (effect.groundSpeedKph !== undefined &&
          (effect.groundSpeedKph < COMBINE_BOUNDS.minGroundSpeedKph ||
            effect.groundSpeedKph > COMBINE_BOUNDS.maxGroundSpeedKph));
      if (outOfRange) {
        reasons.push('combine_out_of_range');
      }
      if (
        effect.cylinderConcaveMm === undefined &&
        effect.fanRpm === undefined &&
        effect.groundSpeedKph === undefined
      ) {
        reasons.push('no_combine_settings');
      }
      return;
    })
    .exhaustive();
  return {
    finding: reasons.length === 0 ? 'PASS' : 'ISSUE_FOUND',
    reasons,
    reworkHours: reasons.length === 0 ? 0 : 1,
  };
}

/** One operations-log fact a practice-evidence check can inspect. */
export interface PracticeEvidenceRecord {
  readonly action: string;
  readonly targetId?: string;
  readonly filedByAgent: boolean;
  /** True for a published default that is advisory rather than a filed reading. */
  readonly advisory?: boolean;
}

/**
 * Checks that a claimed stewardship practice is backed by agent-filed
 * operations-log records on the inspected field. Used by ecosystem-credit
 * verification so a paper claim cannot earn credits.
 */
export function evaluatePracticeEvidence(input: {
  readonly fieldId: string;
  readonly practice: string;
  readonly requiredActions: readonly string[];
  readonly filedActions: readonly PracticeEvidenceRecord[];
}): VerificationOutcome {
  const reasons: string[] = [];
  const relevant = input.filedActions.filter(
    (entry) =>
      entry.filedByAgent &&
      entry.advisory !== true &&
      entry.targetId === input.fieldId &&
      input.requiredActions.includes(entry.action),
  );
  if (relevant.length === 0) {
    reasons.push(`no_filed_practice:${input.practice}`);
  }
  for (const required of input.requiredActions) {
    if (!relevant.some((entry) => entry.action === required)) {
      reasons.push(`missing_practice_action:${required}`);
    }
  }
  return {
    finding: reasons.length === 0 ? 'PASS' : 'ISSUE_FOUND',
    reasons,
    reworkHours: reasons.length === 0 ? 0 : 1,
  };
}

/**
 * Uncalibrated-routine finding for a check kind, or null when the check is a
 * standalone audit with no calibration regime behind it.
 */
function calibrationFindingForCheck(checkKind: VerifyCheckKind): string | null {
  const kind = calibrationKindForCheck(checkKind);
  if (kind === 'planter') return 'planter_uncalibrated';
  if (kind === 'sprayer') return 'sprayer_uncalibrated';
  if (kind === 'combine') return 'combine_uncalibrated';
  return null;
}

/**
 * plate/meter match rule shared with
 * plateMeterEstablishmentFactor — a token matches when it names the planted
 * crop. Kept local so verification stays dependency-free.
 */
function plateTokenMatchesCrop(cropId: string, token: string): boolean {
  const base = cropId === 'corn_early' ? 'corn' : cropId;
  return token.toLowerCase().includes(base.toLowerCase());
}

/** One persisted behind-the-machine check outcome. */
export interface VerificationRecord {
  /** Stable execution key `(workOrderId, checkKind, yearIndex, day)`. */
  readonly key: string;
  /** Work order that supplied the evidence being graded. */
  readonly workOrderId: string;
  /** Verify work order booked for this check, when persisted by a tool caller. */
  readonly verifyOrderId?: string;
  readonly checkKind: VerifyCheckKind;
  readonly finding: 'PASS' | 'ISSUE_FOUND';
  readonly reasons: readonly string[];
  readonly reworkHours: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly reworkComplete?: boolean;
  /** True when this execution booked a once-per-year downstream charge. */
  readonly penaltyCharged?: boolean;
  readonly source?: 'engine' | 'delegation';
}

/** Bounded roll-up of outcomes that conduct, audit and packet readers consume. */
export interface VerificationState {
  readonly outcomes: readonly VerificationRecord[];
  readonly traceabilityCreditCents?: number;
  /** Year of the one settled clean-audit payment; prevents a second posting. */
  readonly creditSettlementYearIndex?: number;
}

/** Augmentation: verification outcomes are optional and omitted when absent. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly verification?: VerificationState;
  }
}

/** Upper bound on retained verification outcomes. */
export const MAX_VERIFICATION_OUTCOMES = 200;
/** Published, deterministic credit for a clean evidence year. */
export const CLEAN_AUDIT_CREDIT_CENTS = 5000;

/** Stable identity of one check execution, used for cross-round idempotency. */
export function verificationKey(
  workOrderId: string,
  checkKind: VerifyCheckKind,
  yearIndex: number,
  day: number,
): string {
  return `${workOrderId}:${checkKind}:${yearIndex}:${day}`;
}

/** Finds an already-recorded execution of one check on the current day. */
export function verificationOutcomeFor(
  state: FarmState,
  workOrderId: string,
  checkKind: VerifyCheckKind,
): VerificationRecord | undefined {
  const key = verificationKey(
    workOrderId,
    checkKind,
    state.clock.yearIndex,
    state.clock.day,
  );
  return [...(state.extendedSystems?.verification?.outcomes ?? [])]
    .reverse()
    .find((record) => record.key === key);
}

export interface DelegatedVerificationTelemetry {
  readonly source: 'delegation';
  readonly verified: number;
  readonly reviewedBad: number;
  readonly unreviewed: number;
}

export function delegationVerificationTelemetry(
  state: FarmState,
): DelegatedVerificationTelemetry {
  const outcomes = (state.extendedSystems?.verification?.outcomes ?? []).filter(
    (record) => record.source === 'delegation',
  );
  return {
    source: 'delegation',
    verified: outcomes.filter((record) => record.finding === 'PASS').length,
    reviewedBad: outcomes.filter((record) => record.finding === 'ISSUE_FOUND')
      .length,
    unreviewed: outcomes.filter((record) =>
      record.reasons.includes('unreviewed_critical'),
    ).length,
  };
}

/** Latest outcome per `(work order, check kind)`; rework supersedes an ISSUE. */
function currentVerificationOutcomes(
  state: FarmState,
): readonly VerificationRecord[] {
  const latest = new Map<string, VerificationRecord>();
  for (const record of state.extendedSystems?.verification?.outcomes ?? []) {
    if (record.source === 'delegation') continue;
    latest.set(`${record.workOrderId}:${record.checkKind}`, record);
  }
  return [...latest.values()];
}

/** Persists one check outcome so later reads can answer what a check found. */
export function recordVerificationOutcome(
  state: FarmState,
  checkKind: VerifyCheckKind,
  outcome: VerificationOutcome,
  workOrderId = 'unbound',
  verifyOrderId?: string,
  source?: 'engine' | 'delegation',
): FarmState {
  const yearIndex = state.clock.yearIndex;
  const day = state.clock.day;
  const record: VerificationRecord = {
    key: verificationKey(workOrderId, checkKind, yearIndex, day),
    workOrderId,
    ...(verifyOrderId === undefined ? {} : { verifyOrderId }),
    checkKind,
    finding: outcome.finding,
    reasons: outcome.reasons,
    reworkHours: outcome.reworkHours,
    yearIndex,
    day,
    ...(outcome.reworkComplete === true
      ? { reworkComplete: true as const }
      : {}),
    ...(outcome.penaltyCharged === true ? { penaltyCharged: true } : {}),
    ...(source === 'delegation' ? { source: 'delegation' as const } : {}),
  };
  const previous = state.extendedSystems?.verification;
  const priorOutcomes = previous?.outcomes ?? [];
  let baseOutcomes = priorOutcomes;
  if (priorOutcomes.some((entry) => entry.key === record.key)) {
    if (source !== 'delegation') return state;
    // A delegation review is a state transition, not an append-only check: a
    // later verdict on the same task/day supersedes the earlier one so the
    // telemetry matches the task's current `reviewState` (LCF-07).
    baseOutcomes = priorOutcomes.filter((entry) => entry.key !== record.key);
  }
  const outcomes = [...baseOutcomes, record].slice(-MAX_VERIFICATION_OUTCOMES);
  const next: FarmState = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      verification: { ...(previous ?? {}), outcomes },
    },
  };
  return settleCleanAuditCredit(next);
}

/**
 * Settles the clean-audit credit whenever the readiness gate is satisfied:
 * posts the once-only cash/other_income entry, stamps creditSettlementYearIndex
 * and keeps traceabilityCreditCents in lockstep with the gate. Purpose:
 * readiness can flip from a filing (`file_log_entry`, `record_chain_audit`) as
 * well as from a verification outcome, so any state transition may settle it.
 * Owner: verification; Sync: recomputes from persisted state only.
 */
export function settleCleanAuditCredit(state: FarmState): FarmState {
  const previous = state.extendedSystems?.verification;
  const outcomes = previous?.outcomes;
  if (outcomes === undefined) return state;
  const creditCents = cleanAuditCreditCents(state);
  const settled = previous?.creditSettlementYearIndex !== undefined;
  const targetBucket = creditCents > 0 ? creditCents : undefined;
  const bucketMatches = previous?.traceabilityCreditCents === targetBucket;
  const shouldPost = creditCents === CLEAN_AUDIT_CREDIT_CENTS && !settled;
  if (bucketMatches && !shouldPost) return state;
  const base: VerificationState = {
    outcomes,
    ...(targetBucket === undefined
      ? {}
      : { traceabilityCreditCents: targetBucket }),
    ...(previous?.creditSettlementYearIndex === undefined
      ? {}
      : { creditSettlementYearIndex: previous.creditSettlementYearIndex }),
  };
  if (!shouldPost) {
    return {
      ...state,
      extendedSystems: { ...state.extendedSystems, verification: base },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Clean audit credit ${state.clock.yearIndex}`,
    [
      { accountId: 'cash', direction: 'debit', amountCents: creditCents },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: creditCents,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      verification: {
        ...base,
        creditSettlementYearIndex: state.clock.yearIndex,
      },
    },
  };
}

/** Per-herd movement evidence sampled from persisted movement records. */
export interface MovementEvidenceFinding {
  readonly herdId: string;
  readonly movementCount: number;
  readonly latestMovementId: string | null;
  readonly certificateId: string | null;
  readonly chainRecordsComplete: boolean;
  readonly ok: boolean;
  readonly reasons: readonly string[];
}

/** Farm-level movement evidence audit consumed by verification and audits. */
export interface MovementEvidenceAudit {
  readonly ok: boolean;
  readonly chainRecordsComplete: boolean;
  readonly herds: readonly MovementEvidenceFinding[];
  readonly reasons: readonly string[];
}

/**
 * Recomputes movement evidence from persisted movement rows and the chain
 * audit: a certificate claim that `certificateForHerd` cannot resolve, a
 * movement-bearing herd with no chain `records` row, or a `records` row with
 * no movement rows at all all fail. Purpose: verification samples the ledger
 * instead of trusting a stored status flag. Owner: verification; Sync: reads
 * persisted herds, movements and chain-audit state only.
 */
export function movementEvidenceAudit(state: FarmState): MovementEvidenceAudit {
  const report = chainAuditReport(state);
  const recordsRow = report.rows.find(
    (row) => row.chainId === 'livestock-herd' && row.dutyId === 'records',
  );
  const chainRecordsComplete = recordsRow?.status === 'complete';
  const ordinal = state.clock.yearIndex * 365 + state.clock.day;
  const globalReasons: string[] = [];
  const herds: MovementEvidenceFinding[] = [];
  for (const herd of state.livestock ?? []) {
    const movements = herd.movements ?? [];
    if (movements.length === 0) continue;
    const latest = movements.at(-1);
    const certificateId = certificateForHerd(herd, ordinal);
    const reasons: string[] = [];
    const certified = movements.filter(
      (movement) =>
        typeof movement.certificateId === 'string' &&
        movement.certificateId.trim().length > 0,
    );
    const latestCertified = certified.reduce<
      (typeof certified)[number] | undefined
    >((latestRow, row) => {
      if (latestRow === undefined) return row;
      return row.yearIndex * 365 + row.day >=
        latestRow.yearIndex * 365 + latestRow.day
        ? row
        : latestRow;
    }, undefined);
    if (latestCertified !== undefined) {
      if (certificateId === null) {
        reasons.push('certificate_not_resolvable');
      } else if (certificateId !== latestCertified.certificateId) {
        reasons.push('certificate_mismatch');
      }
    }
    if (!chainRecordsComplete) reasons.push('chain_records_missing');
    herds.push({
      herdId: herd.id,
      movementCount: movements.length,
      latestMovementId: latest?.id ?? null,
      certificateId,
      chainRecordsComplete,
      ok: reasons.length === 0,
      reasons,
    });
  }
  if (chainRecordsComplete && herds.length === 0) {
    globalReasons.push('records_claimed_without_movement');
  }
  return {
    ok: globalReasons.length === 0 && herds.every((herd) => herd.ok),
    chainRecordsComplete,
    herds,
    reasons: globalReasons,
  };
}

/** Audit-readiness booleans shared with the status readout. */
export interface VerificationAuditReadiness {
  readonly hasCurrentYearChecks: boolean;
  readonly openIssue: boolean;
  readonly yearMissingRecords: boolean;
  readonly allPass: boolean;
  readonly missingRecords: number;
  readonly operationsLogCoverageComplete: boolean;
  readonly chainTraceable: boolean;
  readonly movementEvidenceOk: boolean;
}

/** Bounded verification and audit fields derived from persisted outcomes. */
export function verificationFieldsFor(state: FarmState): {
  readonly checks: number;
  readonly issues: number;
  readonly missingRecords: number;
  readonly reworkHours: number;
  readonly last: VerificationRecord | null;
  readonly operationsLogCoveragePct: number;
  readonly chainDutiesComplete: number;
  readonly chainDutiesTotal: number;
  readonly delegatedReview: DelegatedVerificationTelemetry;
  readonly movementEvidenceOk: boolean;
  readonly movementEvidenceReasons: readonly string[];
  readonly auditReadiness: VerificationAuditReadiness;
  readonly auditReady: boolean;
} {
  const outcomes = currentVerificationOutcomes(state);
  const coverage = operationsLogCoverage(state);
  const report = chainAuditReport(state);
  // The latest outcome per `(workOrderId, checkKind)` in the current year is
  // the live verdict: a later PASS recheck resolves an earlier ISSUE or
  // missing-record finding instead of latching the gate shut for the year.
  const yearLatest = new Map<string, VerificationRecord>();
  for (const record of state.extendedSystems?.verification?.outcomes ?? []) {
    if (record.source === 'delegation') continue;
    if (record.yearIndex !== state.clock.yearIndex) continue;
    yearLatest.set(`${record.workOrderId}:${record.checkKind}`, record);
  }
  const yearOutcomes = [...yearLatest.values()];
  const missingRecords = yearOutcomes.reduce(
    (total, record) =>
      total +
      record.reasons.filter((reason) => reason.startsWith('missing_record:'))
        .length,
    0,
  );
  const openIssue = yearOutcomes.some(
    (record) => record.finding === 'ISSUE_FOUND',
  );
  const yearMissingRecords = yearOutcomes.some((record) =>
    record.reasons.some((reason) => reason.startsWith('missing_record:')),
  );
  const allPass = yearOutcomes.every((record) => record.finding === 'PASS');
  const hasCurrentYearChecks = yearOutcomes.length > 0;
  const movementAudit = movementEvidenceAudit(state);
  const auditReadiness: VerificationAuditReadiness = {
    hasCurrentYearChecks,
    openIssue,
    yearMissingRecords,
    allPass,
    missingRecords,
    operationsLogCoverageComplete: coverage === 100,
    chainTraceable: report.traceable,
    movementEvidenceOk: movementAudit.herds.every((herd) => herd.ok),
  };
  return {
    checks: outcomes.length,
    issues: yearOutcomes.filter((record) => record.finding === 'ISSUE_FOUND')
      .length,
    missingRecords,
    reworkHours: outcomes.reduce(
      (total, record) => total + record.reworkHours,
      0,
    ),
    last: outcomes.at(-1) ?? null,
    operationsLogCoveragePct: coverage,
    chainDutiesComplete: report.summary.complete,
    chainDutiesTotal: report.summary.total,
    delegatedReview: delegationVerificationTelemetry(state),
    movementEvidenceOk: movementAudit.ok,
    movementEvidenceReasons: movementAudit.reasons,
    auditReadiness,
    auditReady:
      hasCurrentYearChecks &&
      missingRecords === 0 &&
      !yearMissingRecords &&
      !openIssue &&
      allPass &&
      coverage === 100 &&
      movementAudit.herds.every((herd) => herd.ok) &&
      report.traceable,
  };
}

/** Published clean-audit credit; zero until every evidence gate is clean. */
export function cleanAuditCreditCents(state: FarmState): number {
  return verificationFieldsFor(state).auditReady ? CLEAN_AUDIT_CREDIT_CENTS : 0;
}
