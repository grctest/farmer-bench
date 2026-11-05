import { PHASES } from '../clock.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../ledger.ts';
import {
  boundMachineIds,
  boundOperatorIds,
  WORK_ORDER_STATUSES,
} from '../scheduler/work-orders.ts';
import type { FarmState } from './types.ts';

/** Rejects state that violates the cheap invariants checked at every phase boundary. */
export function assertStateInvariants(state: FarmState): void {
  if (state.schemaVersion !== 1) {
    throw new TypeError('state schemaVersion must be 1');
  }
  assertClock(state);
  assertUniqueIds(state);
  assertNonNegative(state);
  assertLand(state);
  assertConditions(state);
  assertLivestock(state);
  assertEvents(state);
  assertLedger(state);
  assertScheduledItems(state);
  assertWorkOrders(state);
  assertCropStands(state);
}

function assertWorkOrders(state: FarmState): void {
  for (const order of state.workOrders) {
    if (!WORK_ORDER_STATUSES.includes(order.status)) {
      throw new TypeError(`work order ${order.id} has an invalid status`);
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
      (order.effectData?.kind === 'plant_crop' &&
        order.operation !== 'plant') ||
      (order.effectData?.kind === 'harvest_crop' &&
        order.operation !== 'harvest')
    ) {
      throw new TypeError(
        `work order ${order.id} has invalid crop effect data`,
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
  }
}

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
      stand.yieldUnit.length === 0 ||
      stand.sensitivities.some(
        (sensitivity) =>
          !Number.isFinite(sensitivity) || sensitivity < 0 || sensitivity > 1,
      ) ||
      Math.abs(stand.sensitivities.reduce((sum, value) => sum + value, 0) - 1) >
        1e-9
    ) {
      throw new TypeError(`field ${field.id} has an invalid crop stand`);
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
        values.some((value) => !Number.isFinite(value) || value < 0)
      ) {
        throw new TypeError(
          `field ${field.id} has an invalid crop quality ledger`,
        );
      }
    }
  }
}

function assertLedger(state: FarmState): void {
  assertLedgerBalanced(state.ledger);
  if (accountBalanceCents(state.ledger, 'cash') !== state.finance.cashCents) {
    throw new TypeError('ledger cash must equal the finance cash balance');
  }
}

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

function assertUnique(values: string[], label: string): void {
  if (new Set(values).size !== values.length) {
    throw new TypeError(`state contains duplicate ${label} IDs`);
  }
}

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
    ...state.machinery.machines.map((machine) => ({
      label: `machinery.${machine.machineId}.resaleValueCents`,
      value: machine.resaleValueCents,
    })),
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
  }
  for (const { colony } of state.apiary) {
    if (
      !Number.isFinite(colony.healthPct) ||
      colony.healthPct < 0 ||
      colony.healthPct > 100 ||
      !Number.isFinite(colony.miteLevel) ||
      colony.miteLevel < 0 ||
      colony.miteLevel > 1 ||
      !Number.isFinite(colony.honeyKg) ||
      colony.honeyKg < 0
    ) {
      throw new TypeError(`colony ${colony.id} has invalid condition`);
    }
  }
}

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

function assertScheduledItems(state: FarmState): void {
  for (const item of state.scheduled) {
    if (item.kind !== 'input_delivery') {
      continue;
    }
    if (
      !Number.isSafeInteger(item.dueYearIndex) ||
      (item.dueYearIndex ?? -1) < 0 ||
      !Number.isSafeInteger(item.dueDay) ||
      item.dueDay < 1 ||
      item.dueDay > 365 ||
      item.amountCents === null ||
      !Number.isSafeInteger(item.amountCents) ||
      item.amountCents <= 0 ||
      item.productId === undefined ||
      item.productId.length === 0 ||
      item.inventoryLotId === undefined ||
      item.inventoryLotId.length === 0 ||
      item.supplierId === undefined ||
      item.supplierId.length === 0 ||
      item.unit === undefined ||
      item.unit.length === 0 ||
      !Number.isSafeInteger(item.quantity) ||
      (item.quantity ?? 0) <= 0
    ) {
      throw new TypeError(`scheduled input delivery ${item.id} is invalid`);
    }
  }
}

function assertConditions(state: FarmState): void {
  const conditions = [
    ...state.machinery.machines.map((machine) => machine.condition),
    ...state.structures.map((structure) => structure.condition),
  ];
  if (conditions.some((condition) => condition < 0 || condition > 100)) {
    throw new TypeError('state condition must be between 0 and 100');
  }
}
