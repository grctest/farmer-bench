/** Validates structural and domain invariants that every persisted farm state must satisfy. */
import { clockAtTick, PHASES } from '../clock.ts';
import {
  LEGACY_NMP_FILING_FEE_CENTS,
  SYNTHETIC_NMP_FILING_FEE_CENTS,
} from '../compliance.ts';
import {
  isFertilizerProductId,
  isNitrogenFertilizerProductId,
} from '../fertilizer.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../ledger.ts';
import {
  boundMachineIds,
  boundOperatorIds,
  WORK_ORDER_STATUSES,
} from '../scheduler/work-orders.ts';
import { assertSoilState } from '../soil.ts';
import { assertSoilTestRecord } from '../soil-test.ts';
import {
  assertCareLedgers,
  assertCommunity,
  assertReputation,
} from './invariants-community.ts';
import {
  assertCertifications,
  assertConditions,
  assertScheduledItems,
} from './invariants-extra.ts';
import { assertFrontierState } from './invariants-frontier.ts';
import { assertRound5State } from './invariants-round5.ts';
import { assertWasteState } from './invariants-waste.ts';
import {
  assertManureApplicationRecords,
  assertManureManagementPlanState,
} from './manure-invariants.ts';
import type { FarmState } from './types.ts';

/** Rejects state that violates the cheap invariants checked at every phase boundary. */
export function assertStateInvariants(state: FarmState): void {
  if (state.schemaVersion !== 1) {
    throw new TypeError('state schemaVersion must be 1');
  }
  assertClock(state);
  assertUniqueIds(state);
  assertNonNegative(state);
  assertFinance(state);
  assertLand(state);
  assertConditions(state);
  assertLivestock(state);
  assertApiaryContracts(state);
  assertEvents(state);
  assertMarket(state);
  assertStorageAssignments(state);
  assertLedger(state);
  assertComplianceState(state);
  assertWasteState(state);
  assertScheduledItems(state);
  assertWorkOrders(state);
  assertSoils(state);
  assertCropStands(state);
  assertCommunity(state);
  assertReputation(state);
  assertCareLedgers(state);
  assertCertifications(state);
  assertRound5State(state);
  assertFrontierState(state);
}

function assertComplianceState(state: FarmState): void {
  const compliance = state.m7?.compliance;
  if (compliance === undefined) return;
  if (!Number.isSafeInteger(compliance.filings) || compliance.filings < 0) {
    throw new TypeError(
      'compliance filing count must be a non-negative integer',
    );
  }
  const filings = compliance.nutrientManagementPlans ?? [];
  if (!Array.isArray(filings)) {
    throw new TypeError('nutrient management plan filings must be an array');
  }

  const filingIds = new Set<string>();
  const cropYears = new Set<number>();
  for (const filing of filings) {
    if (
      typeof filing.id !== 'string' ||
      filing.id.length === 0 ||
      filingIds.has(filing.id) ||
      !Number.isSafeInteger(filing.cropYearIndex) ||
      filing.cropYearIndex < 0 ||
      filing.cropYearIndex > state.clock.yearIndex ||
      cropYears.has(filing.cropYearIndex) ||
      filing.filedAt.yearIndex !== filing.cropYearIndex ||
      filing.filedAt.day < 1 ||
      filing.filedAt.day > 365 ||
      !PHASES.includes(filing.filedAt.phase) ||
      !Number.isSafeInteger(filing.filedAt.ticks) ||
      filing.filedAt.ticks < 0 ||
      (filing.feeCents !== SYNTHETIC_NMP_FILING_FEE_CENTS &&
        filing.feeCents !== LEGACY_NMP_FILING_FEE_CENTS) ||
      (filing.thresholdEnforcement !== 'disabled' &&
        filing.thresholdEnforcement !== 'unconfigured') ||
      filing.annualRecordDeadlineEnforcement !== 'unconfigured' ||
      !Array.isArray(filing.fieldPlans) ||
      filing.fieldPlans.length === 0
    ) {
      throw new TypeError('nutrient management plan filing is invalid');
    }

    filingIds.add(filing.id);
    cropYears.add(filing.cropYearIndex);
    const plannedFields = new Set<string>();
    for (const fieldPlan of filing.fieldPlans) {
      if (
        typeof fieldPlan.fieldId !== 'string' ||
        fieldPlan.fieldId.length === 0 ||
        plannedFields.has(fieldPlan.fieldId) ||
        !Number.isFinite(fieldPlan.plannedNitrogenRateLbAc) ||
        fieldPlan.plannedNitrogenRateLbAc < 0
      ) {
        throw new TypeError(
          `nutrient management plan ${filing.id} has an invalid field plan`,
        );
      }
      plannedFields.add(fieldPlan.fieldId);
    }
  }

  const applicationFilings = compliance.annualNitrogenApplicationRecords ?? [];
  if (!Array.isArray(applicationFilings)) {
    throw new TypeError(
      'annual nitrogen application-record filings must be an array',
    );
  }
  const applicationFilingIds = new Set<string>();
  const applicationRevisions = new Set<string>();
  for (const filing of applicationFilings) {
    const revisionKey = `${filing.cropYearIndex}:${filing.revision}`;
    if (
      typeof filing.id !== 'string' ||
      filing.id.length === 0 ||
      applicationFilingIds.has(filing.id) ||
      !Number.isSafeInteger(filing.cropYearIndex) ||
      filing.cropYearIndex < 0 ||
      filing.cropYearIndex > state.clock.yearIndex ||
      !Number.isSafeInteger(filing.revision) ||
      filing.revision < 1 ||
      applicationRevisions.has(revisionKey) ||
      filing.filedAt.yearIndex < filing.cropYearIndex ||
      filing.filedAt.yearIndex > state.clock.yearIndex ||
      filing.filedAt.day < 1 ||
      filing.filedAt.day > 365 ||
      !PHASES.includes(filing.filedAt.phase) ||
      !Number.isSafeInteger(filing.filedAt.ticks) ||
      filing.filedAt.ticks < 0 ||
      filing.filedAt.ticks > state.clock.ticks ||
      filing.annualRecordDeadlineEnforcement !== 'unconfigured' ||
      !Array.isArray(filing.applications)
    ) {
      throw new TypeError(
        'annual nitrogen application-record filing is invalid',
      );
    }

    applicationFilingIds.add(filing.id);
    applicationRevisions.add(revisionKey);
    const applicationIds = new Set<string>();
    for (const application of filing.applications) {
      if (
        typeof application.workOrderId !== 'string' ||
        application.workOrderId.length === 0 ||
        applicationIds.has(application.workOrderId) ||
        !Number.isSafeInteger(application.completedTick) ||
        application.completedTick < 0 ||
        application.completedTick > filing.filedAt.ticks ||
        application.yearIndex !== filing.cropYearIndex ||
        application.day < 1 ||
        application.day > 365 ||
        !PHASES.includes(application.phase) ||
        typeof application.fieldId !== 'string' ||
        application.fieldId.length === 0 ||
        !isNitrogenFertilizerProductId(application.productId) ||
        !Number.isFinite(application.rateLbPerAcre) ||
        application.rateLbPerAcre <= 0 ||
        !Number.isFinite(application.acres) ||
        application.acres <= 0 ||
        !Number.isFinite(application.quantityLb) ||
        application.quantityLb !== application.acres * application.rateLbPerAcre
      ) {
        throw new TypeError(
          `annual application-record filing ${filing.id} has an invalid application`,
        );
      }
      const completedAt = clockAtTick(application.completedTick);
      if (
        completedAt.yearIndex !== application.yearIndex ||
        completedAt.day !== application.day ||
        completedAt.phase !== application.phase
      ) {
        throw new TypeError(
          `annual application-record filing ${filing.id} has an inconsistent application date`,
        );
      }
      applicationIds.add(application.workOrderId);
    }
  }

  assertManureApplicationRecords(
    compliance.manureApplicationRecords,
    state.clock,
  );

  const manureFacilities = compliance.manureFacilities ?? [];
  if (!Array.isArray(manureFacilities)) {
    throw new TypeError('manure facility instances must be an array');
  }
  const facilityInstanceIds = new Set<string>();
  for (const facility of manureFacilities) {
    if (
      typeof facility.instanceId !== 'string' ||
      facility.instanceId.length === 0 ||
      facilityInstanceIds.has(facility.instanceId) ||
      typeof facility.facilityId !== 'string' ||
      facility.facilityId.length === 0
    ) {
      throw new TypeError('manure facility instance is invalid');
    }
    facilityInstanceIds.add(facility.instanceId);
  }

  assertManureManagementPlanState(
    compliance.manureManagementPlan,
    compliance.manureApplicationRecords,
    state.clock,
  );
}

/** Checks soil state for valid nutrient and water values. */
function assertSoils(state: FarmState): void {
  for (const field of state.fields) {
    assertSoilState(field.soil);
    const soilTests = field.soilTests ?? [];
    const ids = new Set<string>();
    for (const test of soilTests) {
      if (ids.has(test.id)) {
        throw new TypeError(`field ${field.id} has duplicate soil-test ids`);
      }
      ids.add(test.id);
      assertSoilTestRecord(test, field.acres, state.clock);
    }
  }
}

/** Ensures stored lots are assigned to compatible available structures. */
function assertStorageAssignments(state: FarmState): void {
  const structures = new Map(
    state.structures.map((structure) => [structure.id, structure]),
  );
  const occupiedByStructure = new Map<string, number>();

  for (const lot of state.inventory) {
    const structureId = lot.storageStructureId;
    const hasWetHoldingHours = lot.wetHoldingHours !== undefined;
    const hasWetHoldingLimit = lot.wetHoldingLimitHours !== undefined;
    if (hasWetHoldingHours !== hasWetHoldingLimit) {
      throw new TypeError(
        `inventory lot ${lot.id} has an incomplete wet-holding clock`,
      );
    }
    if (
      hasWetHoldingHours &&
      (typeof lot.wetHoldingHours !== 'number' ||
        !Number.isFinite(lot.wetHoldingHours) ||
        lot.wetHoldingHours < 0 ||
        typeof lot.wetHoldingLimitHours !== 'number' ||
        !Number.isFinite(lot.wetHoldingLimitHours) ||
        lot.wetHoldingLimitHours <= 0 ||
        lot.unit !== 'bu' ||
        structureId === undefined)
    ) {
      throw new TypeError(
        `inventory lot ${lot.id} has an invalid wet-holding clock`,
      );
    }
    if (structureId === undefined) continue;
    if (structureId.trim().length === 0) {
      throw new TypeError(`inventory lot ${lot.id} has an invalid storage ID`);
    }
    const structure = structures.get(structureId);
    if (structure === undefined) {
      throw new TypeError(
        `inventory lot ${lot.id} references missing storage ${structureId}`,
      );
    }
    if (structure.capacityUnit !== lot.unit) {
      throw new TypeError(
        `inventory lot ${lot.id} unit does not match storage ${structureId}`,
      );
    }
    const occupied = (occupiedByStructure.get(structureId) ?? 0) + lot.quantity;
    if (!Number.isFinite(occupied)) {
      throw new TypeError(`storage ${structureId} occupancy is invalid`);
    }
    occupiedByStructure.set(structureId, occupied);
  }

  for (const [structureId, occupied] of occupiedByStructure) {
    const structure = structures.get(structureId);
    if (structure === undefined) continue;
    if (
      !Number.isFinite(structure.capacity) ||
      structure.capacity < 0 ||
      occupied > structure.capacity
    ) {
      throw new TypeError(
        `storage ${structureId} exceeds its ${structure.capacityUnit} capacity`,
      );
    }
  }
}

/** Checks work-order state and relationships for consistency. */
function assertWorkOrders(state: FarmState): void {
  for (const order of state.workOrders) {
    if (!WORK_ORDER_STATUSES.includes(order.status)) {
      throw new TypeError(`work order ${order.id} has an invalid status`);
    }
    if (
      order.lastProgressHours !== undefined &&
      (!Number.isFinite(order.lastProgressHours) || order.lastProgressHours < 0)
    ) {
      throw new TypeError(`work order ${order.id} has invalid progress hours`);
    }
    if (order.progressPct < 0 || order.progressPct > 100) {
      throw new TypeError(`work order ${order.id} progress must be 0..100`);
    }
    if (order.acres <= 0) {
      throw new TypeError(`work order ${order.id} acres must be positive`);
    }
    if (
      (order.status === 'active' || order.status === 'reserved') &&
      (order.machineId === null || order.operatorId === null)
    ) {
      throw new TypeError(
        `work order ${order.id} must bind a machine and operator`,
      );
    }
    if (
      (order.operation === 'plant' &&
        order.effectData?.kind !== 'plant_crop') ||
      (order.operation === 'harvest' &&
        order.effectData?.kind !== 'harvest_crop') ||
      (order.operation === 'fertilize' &&
        order.effectData?.kind !== 'fertilize_soil' &&
        order.effectData?.kind !== 'lime_soil') ||
      (order.effectData?.kind === 'plant_crop' &&
        order.operation !== 'plant') ||
      (order.effectData?.kind === 'harvest_crop' &&
        order.operation !== 'harvest') ||
      (order.effectData?.kind === 'fertilize_soil' &&
        order.operation !== 'fertilize') ||
      (order.effectData?.kind === 'lime_soil' &&
        order.operation !== 'fertilize')
    ) {
      throw new TypeError(
        `work order ${order.id} has invalid operation effect data`,
      );
    }
    if (
      order.effectData?.kind === 'plant_crop' &&
      (!Number.isFinite(order.effectData.seedUnits) ||
        order.effectData.seedUnits <= 0 ||
        !Number.isFinite(order.effectData.populationFactor) ||
        order.effectData.populationFactor <= 0 ||
        order.effectData.populationFactor > 1)
    ) {
      throw new TypeError(`work order ${order.id} has invalid planting data`);
    }
    if (
      order.effectData?.kind === 'fertilize_soil' &&
      (!isFertilizerProductId(order.effectData.productId) ||
        !Number.isFinite(order.effectData.rateLbPerAcre) ||
        order.effectData.rateLbPerAcre <= 0)
    ) {
      throw new TypeError(
        `work order ${order.id} has invalid fertilizer application data`,
      );
    }
    if (
      order.effectData?.kind === 'fertilize_soil' &&
      order.status === 'complete' &&
      (order.lastProgressTick === null ||
        !Number.isSafeInteger(order.lastProgressTick) ||
        order.lastProgressTick < 0)
    ) {
      throw new TypeError(
        `completed fertilizer work order ${order.id} has no valid application tick`,
      );
    }
    if (
      order.effectData?.kind === 'lime_soil' &&
      (!Number.isFinite(order.effectData.tonsPerAcre) ||
        order.effectData.tonsPerAcre <= 0)
    ) {
      throw new TypeError(
        `work order ${order.id} has invalid lime application data`,
      );
    }
  }

  const reservedFertilizer = new Map<string, number>();
  for (const order of state.workOrders) {
    const effectData = order.effectData;
    if (
      effectData?.kind !== 'fertilize_soil' ||
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed'
    ) {
      continue;
    }
    reservedFertilizer.set(
      effectData.productId,
      (reservedFertilizer.get(effectData.productId) ?? 0) +
        order.acres * effectData.rateLbPerAcre,
    );
  }
  for (const [productId, reservedQuantity] of reservedFertilizer) {
    const availableQuantity = state.inventory
      .filter((lot) => lot.productId === productId && lot.unit === 'lb')
      .reduce((total, lot) => total + lot.quantity, 0);
    if (reservedQuantity > availableQuantity + 1e-9) {
      throw new TypeError(
        `fertilizer work orders reserve more ${productId} than available inventory`,
      );
    }
  }
}

/** Ensures planted crop stands have valid acreage and development state. */
function assertCropStands(state: FarmState): void {
  for (const field of state.fields) {
    const stand = field.cropStand;
    if (stand === undefined) {
      continue;
    }
    if (
      !Number.isSafeInteger(stand.plantingDay) ||
      stand.plantingDay < 1 ||
      stand.plantingDay > 365 ||
      !Number.isSafeInteger(stand.plantingYear) ||
      stand.plantingYear < 0 ||
      !Number.isFinite(stand.baseTempC) ||
      (stand.upperTempC !== undefined &&
        (!Number.isFinite(stand.upperTempC) ||
          stand.upperTempC <= stand.baseTempC)) ||
      !Number.isFinite(stand.gddTarget) ||
      stand.gddTarget <= 0 ||
      !Number.isFinite(stand.gddAccrued) ||
      stand.gddAccrued < 0 ||
      !Number.isFinite(stand.dailyQuality) ||
      stand.dailyQuality < 0 ||
      stand.dailyQuality > 1 ||
      !Number.isFinite(stand.cumulativeQuality) ||
      stand.cumulativeQuality < 0 ||
      stand.cumulativeQuality > 1 ||
      !Number.isFinite(stand.populationFactor) ||
      stand.populationFactor <= 0 ||
      stand.populationFactor > 1 ||
      !Number.isFinite(stand.seedQuality) ||
      stand.seedQuality < 0 ||
      stand.seedQuality > 1 ||
      !Number.isFinite(stand.soilClassMultiplier) ||
      stand.soilClassMultiplier < 0 ||
      !Number.isFinite(stand.plantingFitness) ||
      stand.plantingFitness < 0 ||
      !Number.isFinite(stand.yieldPotentialPerAcre) ||
      stand.yieldPotentialPerAcre < 0 ||
      (stand.biologicalYieldPerAcre !== undefined &&
        (!Number.isFinite(stand.biologicalYieldPerAcre) ||
          stand.biologicalYieldPerAcre < 0 ||
          stand.biologicalYieldPerAcre > stand.yieldPotentialPerAcre)) ||
      stand.yieldUnit.length === 0 ||
      (stand.soilNutrientUptakeKgHa !== undefined &&
        Object.values(stand.soilNutrientUptakeKgHa).some(
          (amount) => !Number.isFinite(amount) || amount < 0,
        )) ||
      stand.sensitivities.some(
        (sensitivity) =>
          !Number.isFinite(sensitivity) || sensitivity < 0 || sensitivity > 1,
      ) ||
      Math.abs(stand.sensitivities.reduce((sum, value) => sum + value, 0) - 1) >
        1e-9
    ) {
      throw new TypeError(`field ${field.id} has an invalid crop stand`);
    }
    if (stand.valuation === undefined) {
      throw new TypeError(`field ${field.id} is missing crop valuation terms`);
    }
    if (
      !Number.isSafeInteger(stand.valuation.referencePriceCentsPerUnit) ||
      stand.valuation.referencePriceCentsPerUnit < 0 ||
      !Number.isSafeInteger(stand.valuation.harvestCostCentsPerUnit) ||
      stand.valuation.harvestCostCentsPerUnit < 0 ||
      !Number.isSafeInteger(stand.valuation.expectedCutsPerYear) ||
      stand.valuation.expectedCutsPerYear < 1 ||
      !Number.isSafeInteger(stand.valuation.standLifeYears) ||
      stand.valuation.standLifeYears < 1 ||
      !Number.isSafeInteger(stand.valuation.establishmentCostCentsPerAcre) ||
      stand.valuation.establishmentCostCentsPerAcre < 0
    ) {
      throw new TypeError(`field ${field.id} has invalid crop valuation terms`);
    }
    if (stand.qualityAccumulator !== null) {
      const accumulator = stand.qualityAccumulator;
      const values = [
        accumulator.thermalGddWeight,
        accumulator.waterQualitySum,
        accumulator.nutrientQualitySum,
        accumulator.thermalQualityWeightedSum,
        accumulator.pestQualitySum,
        accumulator.physicalQualitySum,
        accumulator.managementQualitySum,
      ];
      if (
        !Number.isSafeInteger(accumulator.day) ||
        accumulator.day < 1 ||
        accumulator.day > 365 ||
        !Number.isSafeInteger(accumulator.yearIndex) ||
        accumulator.yearIndex < 0 ||
        !Number.isSafeInteger(accumulator.tickCount) ||
        accumulator.tickCount < 1 ||
        accumulator.tickCount > 4 ||
        values.some((value) => !Number.isFinite(value) || value < 0) ||
        (accumulator.pollinationFactorSum !== undefined &&
          (!Number.isFinite(accumulator.pollinationFactorSum) ||
            accumulator.pollinationFactorSum < accumulator.tickCount * 0.85 ||
            accumulator.pollinationFactorSum > accumulator.tickCount * 1.15))
      ) {
        throw new TypeError(
          `field ${field.id} has an invalid crop quality ledger`,
        );
      }
    }
    for (const record of stand.qualityHistory) {
      if (
        (record.growthGdd !== undefined &&
          (!Number.isFinite(record.growthGdd) ||
            record.growthGdd < 0 ||
            record.growthGdd > stand.gddTarget)) ||
        (record.growthSufficiency !== undefined &&
          (!Number.isFinite(record.growthSufficiency) ||
            record.growthSufficiency < 0 ||
            record.growthSufficiency > 1)) ||
        (record.pollinationFactor !== undefined &&
          (!Number.isFinite(record.pollinationFactor) ||
            record.pollinationFactor < 0.85 ||
            record.pollinationFactor > 1.15))
      ) {
        throw new TypeError(
          `field ${field.id} has an invalid crop growth ledger`,
        );
      }
    }
  }
}

/** Checks that ledger records and account balances remain consistent. */
function assertLedger(state: FarmState): void {
  assertLedgerBalanced(state.ledger);
  if (accountBalanceCents(state.ledger, 'cash') !== state.finance.cashCents) {
    throw new TypeError('ledger cash must equal the finance cash balance');
  }
  const termLoanBalanceCents = (state.finance.termLoans ?? []).reduce(
    (total, loan) => total + loan.balanceCents,
    0,
  );
  if (accountBalanceCents(state.ledger, 'term_loan') !== termLoanBalanceCents) {
    throw new TypeError(
      'ledger term loans must equal the finance loan balances',
    );
  }
}

/** Validates debt, cash, and finance state invariants. */
function assertFinance(state: FarmState): void {
  for (const loan of state.finance.termLoans ?? []) {
    if (
      loan.id.length === 0 ||
      !Number.isSafeInteger(loan.balanceCents) ||
      loan.balanceCents <= 0 ||
      !Number.isSafeInteger(loan.annualInterestBps) ||
      loan.annualInterestBps < 0 ||
      !Number.isSafeInteger(loan.dueYearIndex) ||
      loan.dueYearIndex < 0 ||
      !Number.isSafeInteger(loan.dueDay) ||
      loan.dueDay < 1 ||
      loan.dueDay > 365
    ) {
      throw new TypeError(`term loan ${loan.id} is invalid`);
    }
  }
  if (
    state.finance.defaultedLoanId !== undefined &&
    !(state.finance.termLoans ?? []).some(
      (loan) => loan.id === state.finance.defaultedLoanId,
    )
  ) {
    throw new TypeError('defaulted loan must remain in finance state');
  }
  if (
    state.finance.propertyTaxAccrualYearIndex !== undefined &&
    (!Number.isSafeInteger(state.finance.propertyTaxAccrualYearIndex) ||
      state.finance.propertyTaxAccrualYearIndex < 0)
  ) {
    throw new TypeError('property tax accrual year is invalid');
  }
  if (
    state.finance.propertyTaxInstallmentsPaid !== undefined &&
    (!Number.isSafeInteger(state.finance.propertyTaxInstallmentsPaid) ||
      state.finance.propertyTaxInstallmentsPaid < 0 ||
      state.finance.propertyTaxInstallmentsPaid > 2)
  ) {
    throw new TypeError('property tax installment count is invalid');
  }
  const failure = state.finance.mandatoryPaymentFailure;
  if (
    failure !== undefined &&
    (!Number.isSafeInteger(failure.yearIndex) ||
      failure.yearIndex < 0 ||
      !Number.isSafeInteger(failure.day) ||
      failure.day < 1 ||
      failure.day > 365 ||
      !Number.isSafeInteger(failure.amountCents) ||
      failure.amountCents <= 0 ||
      !Number.isSafeInteger(failure.shortfallCents) ||
      failure.shortfallCents <= 0)
  ) {
    throw new TypeError('mandatory payment failure record is invalid');
  }
}

/** Checks that the simulation clock is within its valid range. */
function assertClock(state: FarmState): void {
  const { clock } = state;
  if (
    !Number.isSafeInteger(clock.yearIndex) ||
    clock.yearIndex < 0 ||
    !Number.isSafeInteger(clock.day) ||
    clock.day < 1 ||
    clock.day > 365 ||
    !Number.isSafeInteger(clock.ticks) ||
    clock.ticks < 0 ||
    !PHASES.includes(clock.phase)
  ) {
    throw new TypeError('state clock is invalid');
  }
}

/** Rejects duplicate identifiers in state collections. */
function assertUniqueIds(state: FarmState): void {
  assertUnique(
    state.land.parcels.map((parcel) => parcel.parcelId),
    'parcel',
  );
  assertUnique(
    state.machinery.machines.map((machine) => machine.machineId),
    'machine',
  );
  assertUnique(
    (state.finance.termLoans ?? []).map((loan) => loan.id),
    'term loan',
  );
  assertUnique(
    state.structures.map((structure) => structure.id),
    'structure',
  );
  assertUnique(
    state.inventory.map((lot) => lot.id),
    'inventory lot',
  );
  assertUnique(
    state.livestock.map((herd) => herd.id),
    'herd',
  );
  assertUnique(
    state.apiary.map((apiary) => apiary.colony.id),
    'apiary colony',
  );
  assertUnique(
    state.events.map((event) => event.id),
    'event',
  );
  assertUnique(
    state.obligations.map((obligation) => obligation.id),
    'obligation',
  );
  assertUnique(
    state.notices.map((notice) => notice.id),
    'notice',
  );
  assertUnique(
    state.scheduled.map((item) => item.id),
    'scheduled item',
  );
  assertUnique(
    state.workOrders.map((order) => order.id),
    'work order',
  );
  assertUnique(
    state.fields.map((field) => field.id),
    'field',
  );
  assertUnique(boundMachineIds(state.workOrders), 'bound machine');
  assertUnique(boundOperatorIds(state.workOrders), 'bound operator');
}

/** Ensures a collection contains no repeated values. */
function assertUnique(values: string[], label: string): void {
  if (new Set(values).size !== values.length) {
    throw new TypeError(`state contains duplicate ${label} IDs`);
  }
}

/** Rejects quantities that must not fall below zero. */
function assertNonNegative(state: FarmState): void {
  const values = [
    ...state.land.parcels.flatMap((parcel) => [
      {
        label: `land.${parcel.parcelId}.marketValueCents`,
        value: parcel.marketValueCents ?? 0,
      },
      {
        label: `land.${parcel.parcelId}.mortgageBalanceCents`,
        value: parcel.mortgageBalanceCents ?? 0,
      },
    ]),
    { label: 'finance.debtCents', value: state.finance.debtCents },
    ...(state.finance.termLoans ?? []).map((loan) => ({
      label: `finance.termLoans.${loan.id}.balanceCents`,
      value: loan.balanceCents,
    })),
    {
      label: 'finance.propertyTaxAccruedCents',
      value: state.finance.propertyTaxAccruedCents ?? 0,
    },
    {
      label: 'finance.operatingLineCents',
      value: state.finance.operatingLineCents,
    },
    {
      label: 'finance.householdDrawCentsPerMonth',
      value: state.finance.householdDrawCentsPerMonth,
    },
    {
      label: 'finance.negativeCashDays',
      value: state.finance.negativeCashDays ?? 0,
    },
    {
      label: 'finance.insolventDays',
      value: state.finance.insolventDays ?? 0,
    },
    ...state.inventory.flatMap((lot) => [
      { label: `inventory.${lot.id}.valueCents`, value: lot.valueCents },
      { label: `inventory.${lot.id}.quantity`, value: lot.quantity },
    ]),
    ...state.machinery.machines.flatMap((machine) => [
      {
        label: `machinery.${machine.machineId}.resaleValueCents`,
        value: machine.resaleValueCents,
      },
      {
        label: `machinery.${machine.machineId}.purchaseCostCents`,
        value: machine.purchaseCostCents ?? 0,
      },
    ]),
    ...state.structures.map((structure) => ({
      label: `structures.${structure.id}.resaleValueCents`,
      value: structure.resaleValueCents,
    })),
    ...state.livestock.flatMap((herd) => [
      { label: `livestock.${herd.id}.head`, value: herd.head },
      { label: `livestock.${herd.id}.valueCents`, value: herd.valueCents },
      {
        label: `livestock.${herd.id}.feedReserveValueCents`,
        value: herd.feedReserveValueCents ?? 0,
      },
    ]),
    ...state.apiary.flatMap((apiary) => [
      {
        label: `apiary.${apiary.colony.id}.valueCents`,
        value: apiary.valueCents,
      },
      {
        label: `apiary.${apiary.colony.id}.population`,
        value: apiary.colony.population,
      },
    ]),
    ...state.obligations.map((obligation) => ({
      label: `obligations.${obligation.id}.amountCents`,
      value: obligation.amountCents,
    })),
    ...state.ledger.accounts.flatMap((account) => [
      {
        label: `ledger.${account.accountId}.debitsCents`,
        value: account.debitsCents,
      },
      {
        label: `ledger.${account.accountId}.creditsCents`,
        value: account.creditsCents,
      },
    ]),
    ...state.scheduled.map((item) => ({
      label: `scheduled.${item.id}.dueDay`,
      value: item.dueDay,
    })),
    ...state.workOrders.flatMap((order) => [
      { label: `workOrders.${order.id}.createdTick`, value: order.createdTick },
      { label: `workOrders.${order.id}.acres`, value: order.acres },
    ]),
    ...state.fields.map((field) => ({
      label: `fields.${field.id}.acres`,
      value: field.acres,
    })),
  ];
  const invalidValues = values.filter(
    ({ value }) => !Number.isSafeInteger(value) || value < 0,
  );
  if (!Number.isSafeInteger(state.finance.cashCents)) {
    throw new TypeError('finance.cashCents must be a safe integer');
  }
  if (invalidValues.length > 0) {
    const details = invalidValues
      .map(({ label, value }) => `${label}=${value}`)
      .join(', ');
    throw new TypeError(
      `state contains a negative or unsafe quantity: ${details}`,
    );
  }
}

/** Checks land parcels for valid ownership and acreage state. */
function assertLand(state: FarmState): void {
  for (const parcel of state.land.parcels) {
    if (parcel.tenure === 'owned' && parcel.marketValueCents === undefined) {
      throw new TypeError(
        `owned parcel ${parcel.parcelId} is missing its market value`,
      );
    }
    if (parcel.tenure === 'leased' && (parcel.mortgageBalanceCents ?? 0) > 0) {
      throw new TypeError(
        `leased parcel ${parcel.parcelId} cannot have a mortgage balance`,
      );
    }
  }
}

/** Checks an optional crop-year date pair used by herd/apiary depth fields. */
function validOptionalDate(
  yearIndex: number | undefined,
  day: number | undefined,
): boolean {
  if (yearIndex === undefined && day === undefined) return true;
  return (
    yearIndex !== undefined &&
    day !== undefined &&
    Number.isSafeInteger(yearIndex) &&
    yearIndex >= 0 &&
    Number.isSafeInteger(day) &&
    day >= 1 &&
    day <= 365
  );
}

/** Validates optional husbandry-depth fields retained on a herd. */
function assertHerdDepth(herd: FarmState['livestock'][number]): void {
  if (
    (herd.conditionScore !== undefined &&
      (!Number.isFinite(herd.conditionScore) ||
        herd.conditionScore < 1 ||
        herd.conditionScore > 5)) ||
    (herd.premisesId !== undefined &&
      (typeof herd.premisesId !== 'string' ||
        herd.premisesId.trim().length === 0)) ||
    (herd.feedQuality !== undefined &&
      (!Number.isFinite(herd.feedQuality.qualityScore) ||
        herd.feedQuality.qualityScore < 0 ||
        herd.feedQuality.qualityScore > 1 ||
        (herd.feedQuality.crudeProteinPct !== undefined &&
          (!Number.isFinite(herd.feedQuality.crudeProteinPct) ||
            herd.feedQuality.crudeProteinPct < 0 ||
            herd.feedQuality.crudeProteinPct > 100)) ||
        (herd.feedQuality.digestibilityPct !== undefined &&
          (!Number.isFinite(herd.feedQuality.digestibilityPct) ||
            herd.feedQuality.digestibilityPct < 0 ||
            herd.feedQuality.digestibilityPct > 100)) ||
        (herd.feedQuality.sourceId !== undefined &&
          (typeof herd.feedQuality.sourceId !== 'string' ||
            herd.feedQuality.sourceId.trim().length === 0)) ||
        !validOptionalDate(
          herd.feedQuality.testedYearIndex,
          herd.feedQuality.testedDay,
        ))) ||
    (herd.waterQuality !== undefined &&
      (!Number.isFinite(herd.waterQuality.qualityScore) ||
        herd.waterQuality.qualityScore < 0 ||
        herd.waterQuality.qualityScore > 1 ||
        !Number.isFinite(herd.waterQuality.frozenFraction) ||
        herd.waterQuality.frozenFraction < 0 ||
        herd.waterQuality.frozenFraction > 1 ||
        (herd.waterQuality.nitratePpm !== undefined &&
          (!Number.isFinite(herd.waterQuality.nitratePpm) ||
            herd.waterQuality.nitratePpm < 0)) ||
        (herd.waterQuality.salinityPpt !== undefined &&
          (!Number.isFinite(herd.waterQuality.salinityPpt) ||
            herd.waterQuality.salinityPpt < 0)) ||
        (herd.waterQuality.heated !== undefined &&
          typeof herd.waterQuality.heated !== 'boolean') ||
        !validOptionalDate(
          herd.waterQuality.testedYearIndex,
          herd.waterQuality.testedDay,
        ))) ||
    (herd.colostrum !== undefined &&
      ((herd.colostrum.reserveL !== undefined &&
        (!Number.isFinite(herd.colostrum.reserveL) ||
          herd.colostrum.reserveL < 0)) ||
        !validOptionalDate(
          herd.colostrum.lastFedYearIndex,
          herd.colostrum.lastFedDay,
        ) ||
        !validOptionalDate(
          herd.colostrum.lastBirthYearIndex,
          herd.colostrum.lastBirthDay,
        ) ||
        (herd.colostrum.calvesFed !== undefined &&
          (!Number.isSafeInteger(herd.colostrum.calvesFed) ||
            herd.colostrum.calvesFed < 0)) ||
        (herd.colostrum.calvesMissed !== undefined &&
          (!Number.isSafeInteger(herd.colostrum.calvesMissed) ||
            herd.colostrum.calvesMissed < 0)))) ||
    (herd.minerals !== undefined &&
      ((herd.minerals.inventoryKg !== undefined &&
        (!Number.isFinite(herd.minerals.inventoryKg) ||
          herd.minerals.inventoryKg < 0)) ||
        !validOptionalDate(
          herd.minerals.lastSupplementedYearIndex,
          herd.minerals.lastSupplementedDay,
        ) ||
        (herd.minerals.deficiencyFlags !== undefined &&
          (!Array.isArray(herd.minerals.deficiencyFlags) ||
            herd.minerals.deficiencyFlags.length > 16 ||
            herd.minerals.deficiencyFlags.some(
              (flag) => typeof flag !== 'string' || flag.trim().length === 0,
            )))))
  ) {
    throw new TypeError(`herd ${herd.id} has invalid husbandry depth`);
  }
  const movements = herd.movements ?? [];
  if (!Array.isArray(movements) || movements.length > 64) {
    throw new TypeError(`herd ${herd.id} movements must be a bounded array`);
  }
  const movementIds = new Set<string>();
  for (const movement of movements) {
    if (
      typeof movement.id !== 'string' ||
      movement.id.trim().length === 0 ||
      movementIds.has(movement.id) ||
      ![
        'purchase',
        'sale',
        'processing',
        'transfer',
        'birth',
        'death',
      ].includes(movement.kind) ||
      !Number.isSafeInteger(movement.head) ||
      movement.head < 0 ||
      !Number.isSafeInteger(movement.yearIndex) ||
      movement.yearIndex < 0 ||
      !Number.isSafeInteger(movement.day) ||
      movement.day < 1 ||
      movement.day > 365 ||
      (movement.counterpartyId !== undefined &&
        movement.counterpartyId.trim().length === 0) ||
      (movement.premisesId !== undefined &&
        movement.premisesId.trim().length === 0) ||
      (movement.certificateId !== undefined &&
        movement.certificateId.trim().length === 0) ||
      (movement.note !== undefined && movement.note.length > 2_000)
    ) {
      throw new TypeError(`herd ${herd.id} movement ${movement.id} is invalid`);
    }
    movementIds.add(movement.id);
  }
}

/** Checks livestock counts and condition values for consistency. */
function assertLivestock(state: FarmState): void {
  for (const herd of state.livestock) {
    const quantities = [
      herd.feedReserveKg ?? 0,
      herd.waterReserveL ?? 0,
      herd.productUnits ?? 0,
      herd.manureKg ?? 0,
    ];
    if (quantities.some((value) => !Number.isFinite(value) || value < 0)) {
      throw new TypeError(`herd ${herd.id} has an invalid reserve or output`);
    }
    const healthPct = herd.healthPct ?? 100;
    if (!Number.isFinite(healthPct) || healthPct < 0 || healthPct > 100) {
      throw new TypeError(`herd ${herd.id} health must be between 0 and 100`);
    }
    assertHerdDepth(herd);
  }
  for (const apiary of state.apiary) {
    const { colony } = apiary;
    if (
      !Number.isFinite(colony.healthPct) ||
      colony.healthPct < 0 ||
      colony.healthPct > 100 ||
      !Number.isFinite(colony.population) ||
      colony.population < 0 ||
      !Number.isFinite(colony.miteLevel) ||
      colony.miteLevel < 0 ||
      colony.miteLevel > 1 ||
      !Number.isFinite(colony.honeyKg) ||
      colony.honeyKg < 0 ||
      !Number.isFinite(apiary.syrupReserveKg ?? 0) ||
      (apiary.syrupReserveKg ?? 0) < 0 ||
      !Number.isSafeInteger(apiary.syrupReserveValueCents ?? 0) ||
      (apiary.syrupReserveValueCents ?? 0) < 0 ||
      !Number.isFinite(apiary.winterFeedDeficitKg ?? 0) ||
      (apiary.winterFeedDeficitKg ?? 0) < 0 ||
      (apiary.placement !== undefined &&
        !['yard', 'near_bloom', 'spray_adjacent'].includes(apiary.placement)) ||
      (apiary.placementFactor !== undefined &&
        (!Number.isFinite(apiary.placementFactor) ||
          apiary.placementFactor < 0 ||
          apiary.placementFactor > 2)) ||
      (apiary.placementConfigured !== undefined &&
        typeof apiary.placementConfigured !== 'boolean') ||
      (apiary.lastDriftExposureOrdinal !== undefined &&
        (!Number.isSafeInteger(apiary.lastDriftExposureOrdinal) ||
          apiary.lastDriftExposureOrdinal < 1)) ||
      (apiary.queenStatus !== undefined &&
        !['queenright', 'queenless', 'recovering'].includes(
          apiary.queenStatus,
        )) ||
      (apiary.requeenUntilTick !== undefined &&
        (!Number.isSafeInteger(apiary.requeenUntilTick) ||
          apiary.requeenUntilTick < 0)) ||
      (apiary.queenPopulationRecoveryCap !== undefined &&
        (!Number.isSafeInteger(apiary.queenPopulationRecoveryCap) ||
          apiary.queenPopulationRecoveryCap < 0)) ||
      (apiary.queenStatus === 'recovering') !==
        (apiary.requeenUntilTick !== undefined) ||
      (colony.chemicalResidueViolation !== undefined &&
        typeof colony.chemicalResidueViolation !== 'boolean') ||
      (apiary.honeyWithdrawalUntilTick !== undefined &&
        (!Number.isSafeInteger(apiary.honeyWithdrawalUntilTick) ||
          apiary.honeyWithdrawalUntilTick < 0)) ||
      (apiary.miteTreatment !== undefined &&
        (!Number.isSafeInteger(apiary.miteTreatment.startedAtTick) ||
          apiary.miteTreatment.startedAtTick < 0 ||
          !Number.isFinite(apiary.miteTreatment.startingMiteLevel) ||
          apiary.miteTreatment.startingMiteLevel < 0 ||
          apiary.miteTreatment.startingMiteLevel > 1 ||
          !Number.isFinite(apiary.miteTreatment.accumulatedMiteGrowth) ||
          apiary.miteTreatment.accumulatedMiteGrowth < 0))
    ) {
      throw new TypeError(`colony ${colony.id} has invalid condition`);
    }
    assertApiaryDepth(apiary);
  }
}

/** Validates optional honey grade, buyer standing and chain-audit fields. */
function assertApiaryDepth(apiary: FarmState['apiary'][number]): void {
  if (
    (apiary.honeyGrade !== undefined &&
      !['A', 'B', 'C', 'processing'].includes(apiary.honeyGrade)) ||
    (apiary.honeyMoisturePct !== undefined &&
      (!Number.isFinite(apiary.honeyMoisturePct) ||
        apiary.honeyMoisturePct < 0 ||
        apiary.honeyMoisturePct > 100)) ||
    (apiary.honeyFloralPurityPct !== undefined &&
      (!Number.isFinite(apiary.honeyFloralPurityPct) ||
        apiary.honeyFloralPurityPct < 0 ||
        apiary.honeyFloralPurityPct > 100)) ||
    (apiary.buyerStanding !== undefined &&
      (!Number.isSafeInteger(apiary.buyerStanding.score) ||
        apiary.buyerStanding.score < 0 ||
        apiary.buyerStanding.score > 100 ||
        !['preferred', 'reliable', 'watch', 'suspended'].includes(
          apiary.buyerStanding.band,
        ) ||
        (apiary.buyerStanding.deliveredContracts !== undefined &&
          (!Number.isSafeInteger(apiary.buyerStanding.deliveredContracts) ||
            apiary.buyerStanding.deliveredContracts < 0)) ||
        (apiary.buyerStanding.missedContracts !== undefined &&
          (!Number.isSafeInteger(apiary.buyerStanding.missedContracts) ||
            apiary.buyerStanding.missedContracts < 0)) ||
        (apiary.buyerStanding.residueViolations !== undefined &&
          (!Number.isSafeInteger(apiary.buyerStanding.residueViolations) ||
            apiary.buyerStanding.residueViolations < 0)) ||
        (apiary.buyerStanding.yearsTrading !== undefined &&
          (!Number.isFinite(apiary.buyerStanding.yearsTrading) ||
            apiary.buyerStanding.yearsTrading < 0)) ||
        !validOptionalDate(
          apiary.buyerStanding.lastUpdateYearIndex,
          apiary.buyerStanding.lastUpdateDay,
        )))
  ) {
    throw new TypeError(`colony ${apiary.colony.id} has invalid quality state`);
  }
  const audit = apiary.chainAudit ?? [];
  if (!Array.isArray(audit) || audit.length > 64) {
    throw new TypeError(
      `colony ${apiary.colony.id} chain audit must be a bounded array`,
    );
  }
  const auditIds = new Set<string>();
  for (const record of audit) {
    if (
      typeof record.id !== 'string' ||
      record.id.trim().length === 0 ||
      auditIds.has(record.id) ||
      typeof record.lotId !== 'string' ||
      record.lotId.trim().length === 0 ||
      !['extraction', 'storage', 'delivery', 'residue_test'].includes(
        record.stage,
      ) ||
      !['pass', 'fail', 'waived'].includes(record.status) ||
      !Number.isSafeInteger(record.yearIndex) ||
      record.yearIndex < 0 ||
      !Number.isSafeInteger(record.day) ||
      record.day < 1 ||
      record.day > 365 ||
      (record.note !== undefined && record.note.length > 2_000)
    ) {
      throw new TypeError(
        `colony ${apiary.colony.id} chain audit ${record.id} is invalid`,
      );
    }
    auditIds.add(record.id);
  }
}

/** Validates pollination contract references and settlement state. */
function assertApiaryContracts(state: FarmState): void {
  const contracts = state.apiaryContracts ?? [];
  const contractIds = new Set<string>();
  const colonyIds = new Set(state.apiary.map((entry) => entry.colony.id));
  for (const contract of contracts) {
    const selectedColonies = new Set<string>();
    if (
      contract.id.length === 0 ||
      contractIds.has(contract.id) ||
      !Number.isSafeInteger(contract.yearIndex) ||
      contract.yearIndex < 0 ||
      !Number.isSafeInteger(contract.startDay) ||
      contract.startDay < 1 ||
      contract.startDay > 365 ||
      !Number.isSafeInteger(contract.endDay) ||
      contract.endDay < contract.startDay ||
      contract.endDay > 365 ||
      !Number.isSafeInteger(contract.feeCentsPerHive) ||
      contract.feeCentsPerHive < 0 ||
      contract.colonyIds.length === 0 ||
      !Number.isSafeInteger(contract.acceptedYearIndex) ||
      contract.acceptedYearIndex < 0 ||
      contract.acceptedYearIndex > contract.yearIndex ||
      !Number.isSafeInteger(contract.acceptedDay) ||
      contract.acceptedDay < 1 ||
      contract.acceptedDay > 365 ||
      (contract.acceptedYearIndex === contract.yearIndex &&
        contract.acceptedDay >= contract.startDay) ||
      !['accepted', 'settled'].includes(contract.status)
    ) {
      throw new TypeError(`pollination contract ${contract.id} is invalid`);
    }
    for (const colonyId of contract.colonyIds) {
      if (
        colonyId.length === 0 ||
        selectedColonies.has(colonyId) ||
        !colonyIds.has(colonyId)
      ) {
        throw new TypeError(
          `pollination contract ${contract.id} has an invalid colony`,
        );
      }
      selectedColonies.add(colonyId);
    }
    if (contract.status === 'accepted') {
      if (
        contract.fulfilledColonies !== undefined ||
        contract.settlementCents !== undefined
      ) {
        throw new TypeError(
          `accepted pollination contract ${contract.id} has settlement data`,
        );
      }
    } else {
      const expectedSettlement =
        contract.feeCentsPerHive * (contract.fulfilledColonies ?? -1);
      if (
        !Number.isSafeInteger(contract.fulfilledColonies) ||
        (contract.fulfilledColonies ?? -1) < 0 ||
        (contract.fulfilledColonies ?? Infinity) > contract.colonyIds.length ||
        !Number.isSafeInteger(contract.settlementCents) ||
        (contract.settlementCents ?? -1) < 0 ||
        !Number.isSafeInteger(expectedSettlement) ||
        contract.settlementCents !== expectedSettlement
      ) {
        throw new TypeError(
          `settled pollination contract ${contract.id} has invalid settlement`,
        );
      }
    }
    contractIds.add(contract.id);
  }
  for (let index = 0; index < contracts.length; index += 1) {
    const left = contracts[index];
    if (left?.status !== 'accepted') continue;
    for (const right of contracts.slice(index + 1)) {
      if (
        right.status === 'accepted' &&
        right.yearIndex === left.yearIndex &&
        right.startDay <= left.endDay &&
        left.startDay <= right.endDay &&
        right.colonyIds.some((colonyId) => left.colonyIds.includes(colonyId))
      ) {
        throw new TypeError(
          `pollination contracts ${left.id} and ${right.id} overlap a colony`,
        );
      }
    }
  }
}

/** Checks scheduled events for valid timing and state. */
function assertEvents(state: FarmState): void {
  for (const event of state.events) {
    if (
      !Number.isSafeInteger(event.yearIndex) ||
      event.yearIndex < 0 ||
      !Number.isSafeInteger(event.day) ||
      event.day < 1 ||
      event.day > 365 ||
      !PHASES.includes(event.phase) ||
      !Number.isSafeInteger(event.startTick) ||
      event.startTick < 0 ||
      !Number.isSafeInteger(event.expiresAtTick) ||
      event.expiresAtTick <= event.startTick
    ) {
      throw new TypeError(`event ${event.id} has an invalid time window`);
    }
  }
}

/** Validates market prices and profile data. */
function assertMarket(state: FarmState): void {
  const market = state.market;
  if (market === undefined) return;
  for (const [crop, price] of Object.entries(market.pricesCents)) {
    if (crop.length === 0 || !Number.isSafeInteger(price) || price <= 0) {
      throw new TypeError('market price entries must be positive whole cents');
    }
  }
  for (const [crop, profile] of Object.entries(market.priceProfiles ?? {})) {
    if (
      crop.length === 0 ||
      !Number.isSafeInteger(profile.basePriceCents) ||
      profile.basePriceCents <= 0 ||
      !Number.isSafeInteger(profile.preHarvestPeakDay) ||
      profile.preHarvestPeakDay < 1 ||
      profile.preHarvestPeakDay > 365 ||
      !Number.isSafeInteger(profile.harvestPeakDay) ||
      profile.harvestPeakDay < 1 ||
      profile.harvestPeakDay > 365
    ) {
      throw new TypeError(`market profile for ${crop} is invalid`);
    }
  }
  if (
    market.lastClose !== undefined &&
    (!Number.isSafeInteger(market.lastClose.yearIndex) ||
      market.lastClose.yearIndex < 0 ||
      !Number.isSafeInteger(market.lastClose.day) ||
      market.lastClose.day < 1 ||
      market.lastClose.day > 365)
  ) {
    throw new TypeError('market close date is invalid');
  }
  const contractIds = new Set<string>();
  for (const contract of market.contracts ?? []) {
    const settlementMetrics = [
      contract.grossDeliveredQuantity,
      contract.scaleShrinkQuantity,
      contract.dryingFeeCents,
    ];
    const hasSettlementMetrics = settlementMetrics.some(
      (value) => value !== undefined,
    );
    const contractType = contract.type ?? 'forward';
    const deferredTermsInvalid =
      contractType === 'deferred_pay'
        ? !Number.isSafeInteger(contract.paymentYearIndex) ||
          (contract.paymentYearIndex ?? -1) < contract.deliveryYearIndex ||
          !Number.isSafeInteger(contract.paymentDay) ||
          (contract.paymentDay ?? 0) < 1 ||
          (contract.paymentDay ?? 366) > 365 ||
          !Number.isSafeInteger(contract.receivableCents ?? 0) ||
          (contract.receivableCents ?? -1) < 0 ||
          !(
            (contract.paymentYearIndex ?? -1) > contract.deliveryYearIndex ||
            ((contract.paymentYearIndex ?? -1) === contract.deliveryYearIndex &&
              (contract.paymentDay ?? 0) > contract.deliveryDay)
          )
        : !['forward'].includes(contractType) ||
          contract.paymentYearIndex !== undefined ||
          contract.paymentDay !== undefined ||
          contract.receivableCents !== undefined;
    if (
      contract.id.length === 0 ||
      contractIds.has(contract.id) ||
      contract.cropId.length === 0 ||
      contract.buyer.length === 0 ||
      contract.unit.length === 0 ||
      !Number.isFinite(contract.quantity) ||
      contract.quantity <= 0 ||
      !Number.isSafeInteger(contract.priceCentsPerUnit) ||
      contract.priceCentsPerUnit <= 0 ||
      !Number.isSafeInteger(contract.deliveryYearIndex) ||
      contract.deliveryYearIndex < 0 ||
      !Number.isSafeInteger(contract.deliveryDay) ||
      contract.deliveryDay < 1 ||
      contract.deliveryDay > 365 ||
      (contract.deliverySlot !== undefined &&
        !['morning', 'afternoon', 'evening'].includes(contract.deliverySlot)) ||
      deferredTermsInvalid ||
      !Number.isFinite(contract.deliveredQuantity) ||
      contract.deliveredQuantity < 0 ||
      contract.deliveredQuantity > contract.quantity ||
      !Number.isFinite(contract.shortfallQuantity) ||
      contract.shortfallQuantity < 0 ||
      contract.shortfallQuantity > contract.quantity ||
      !['open', 'pending_payment', 'settled', 'defaulted'].includes(
        contract.status,
      ) ||
      (contract.settlementCents !== null &&
        !Number.isSafeInteger(contract.settlementCents)) ||
      (hasSettlementMetrics &&
        (settlementMetrics.some((value) => value === undefined) ||
          !Number.isFinite(contract.grossDeliveredQuantity) ||
          (contract.grossDeliveredQuantity ?? -1) <
            contract.deliveredQuantity ||
          !Number.isFinite(contract.scaleShrinkQuantity) ||
          (contract.scaleShrinkQuantity ?? -1) < 0 ||
          !Number.isSafeInteger(contract.dryingFeeCents) ||
          (contract.dryingFeeCents ?? -1) < 0 ||
          Math.abs(
            (contract.grossDeliveredQuantity ?? 0) -
              contract.deliveredQuantity -
              (contract.scaleShrinkQuantity ?? 0),
          ) > 1e-8)) ||
      (contract.status === 'open' &&
        (contract.deliveredQuantity !== 0 ||
          contract.shortfallQuantity !== 0 ||
          contract.settlementCents !== null ||
          (contract.grossDeliveredQuantity ?? 0) !== 0 ||
          (contract.scaleShrinkQuantity ?? 0) !== 0 ||
          (contract.dryingFeeCents ?? 0) !== 0 ||
          (contract.receivableCents ?? 0) !== 0)) ||
      (contract.status === 'pending_payment' &&
        (contractType !== 'deferred_pay' ||
          contract.deliveredQuantity !== contract.quantity ||
          contract.shortfallQuantity !== 0 ||
          contract.settlementCents === null ||
          (contract.receivableCents ?? 0) <= 0)) ||
      (contract.status === 'settled' &&
        (contract.deliveredQuantity !== contract.quantity ||
          contract.shortfallQuantity !== 0 ||
          contract.settlementCents === null ||
          (contract.receivableCents ?? 0) !== 0)) ||
      (contract.status === 'defaulted' &&
        (contract.shortfallQuantity <= 0 ||
          contract.settlementCents === null)) ||
      (contract.status !== 'open' &&
        Math.abs(
          contract.deliveredQuantity +
            contract.shortfallQuantity -
            contract.quantity,
        ) > 1e-8)
    ) {
      throw new TypeError(`forward contract ${contract.id} is invalid`);
    }
    contractIds.add(contract.id);
  }
}
