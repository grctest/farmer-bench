/** Validates the optional sensing, marketing and water state without implementing mechanics. */
import { type FlowerQualityState, isFlowerGrade } from '../flower-quality.ts';
import { SENSOR_CATALOG } from '../info-sensors.ts';
import { MAX_ADVICE_READS } from '../info-state.ts';
import { FORECAST_SUBMISSION_LIMIT } from '../marketing-plan.ts';
import { SCOUTING_HISTORY_LIMIT } from '../scouting.ts';
import type {
  FarmState,
  FieldCropQualityState,
  FieldState,
  ForecastRecordState,
  HerdState,
  InventoryStorageQualityState,
  LandAuctionLotState,
  LandAuctionState,
  MarketingPlanState,
  RentRenegotiationState,
  SensorState,
  StripTrialState,
  WaterState,
} from './types.ts';

export const SENSOR_KINDS: ReadonlySet<string> = new Set([
  'soil_moisture',
  'soil_probe',
  'weather_station',
  'yield_monitor',
  'herd_collar',
  'imagery',
]);

/** Kinds an installed `infoNetwork.sensors` record may carry. */
const INSTALLED_SENSOR_KINDS: ReadonlySet<string> = new Set([
  'weather_station',
  'soil_probe',
  'field_sensor',
  'market_terminal',
]);

const SENSOR_SOURCES: ReadonlySet<string> = new Set([
  'walk',
  'trap',
  'sensor',
  'drone',
  'report',
]);

const TRIAL_STATUSES: ReadonlySet<string> = new Set([
  'planned',
  'running',
  'complete',
  'abandoned',
]);

const PLAN_STATUSES: ReadonlySet<string> = new Set([
  'draft',
  'active',
  'closed',
]);

const AUCTION_KINDS: ReadonlySet<string> = new Set(['sale', 'rent', 'renewal']);

const AUCTION_STATUSES: ReadonlySet<string> = new Set([
  'open',
  'closed',
  'won',
  'lost',
  'withdrawn',
]);

const RENEGOTIATION_STATUSES: ReadonlySet<string> = new Set([
  'pending',
  'accepted',
  'refused',
  'expired',
]);

const MAX_ROUND5_ENTRIES = 400;

// @lat: [[invariants#Invariants#Sensing, water, waste, manure]]
/** Runs every optional sensing, marketing and water structural check. */
export function assertSensingMarketingWaterState(state: FarmState): void {
  assertSensors(state.sensors, state.fields);
  assertFieldSensingState(state.fields);
  assertInventoryStorageQuality(state);
  assertStripTrials(state.stripTrials, state);
  assertMarketingPlan(state.marketingPlan);
  assertForecasts(state.forecasts);
  assertWater(state.water, state);
  assertLandAuctions(state.landAuctions, state);
  assertDairySensingState(state.livestock);
  assertInfoNetworkExtendedState(state);
}

/** Assert sensors. */
function assertSensors(
  sensors: readonly SensorState[] | undefined,
  fields: readonly FieldState[] | undefined,
): void {
  if (sensors === undefined) return;
  if (!Array.isArray(sensors) || sensors.length > MAX_ROUND5_ENTRIES) {
    throw new TypeError('sensors must be a bounded array');
  }
  const ids = new Set<string>();
  const fieldIds = new Set((fields ?? []).map((field) => field.id));
  for (const sensor of sensors) {
    if (
      !nonEmpty(sensor.id) ||
      ids.has(sensor.id) ||
      !nonEmpty(sensor.sensorId) ||
      // A sensor id that is not a catalog row has no published price, noise or
      // lifetime authority, so it can never be a legitimate install.
      !SENSOR_CATALOG.some((entry) => entry.id === sensor.sensorId) ||
      !SENSOR_KINDS.has(sensor.kind) ||
      !isYear(sensor.installedYearIndex) ||
      !isDay(sensor.installedDay) ||
      (sensor.fieldId !== undefined && !nonEmpty(sensor.fieldId)) ||
      (sensor.fieldId !== undefined &&
        fields !== undefined &&
        !fieldIds.has(sensor.fieldId)) ||
      (sensor.fieldId !== undefined &&
        SENSOR_CATALOG.some(
          (entry) =>
            entry.id === sensor.sensorId && entry.coverageAcres === null,
        )) ||
      (sensor.herdId !== undefined && !nonEmpty(sensor.herdId)) ||
      (sensor.coverageAcres !== undefined &&
        !nonNegativeFinite(sensor.coverageAcres)) ||
      (sensor.accuracy !== undefined && !unitInterval(sensor.accuracy)) ||
      (sensor.drift !== undefined && !unitInterval(sensor.drift)) ||
      !optionalDate(sensor.lastReadingYearIndex, sensor.lastReadingDay) ||
      !optionalDate(sensor.outageUntilYearIndex, sensor.outageUntilDay) ||
      typeof sensor.active !== 'boolean'
    ) {
      throw new TypeError(`sensor ${sensor.id} is invalid`);
    }
    ids.add(sensor.id);
  }
}

/** Assert field sensing state. */
function assertFieldSensingState(fields: readonly FieldState[]): void {
  const scoutingIds = new Set<string>();
  for (const field of fields) {
    for (const observation of field.scoutingHistory ?? []) {
      if (
        !nonEmpty(observation.id) ||
        scoutingIds.has(observation.id) ||
        !isYear(observation.yearIndex) ||
        !isDay(observation.day) ||
        !unitInterval(observation.pressure) ||
        !unitInterval(observation.uncertainty) ||
        !SENSOR_SOURCES.has(observation.source) ||
        (observation.zoneId !== undefined && !nonEmpty(observation.zoneId)) ||
        (observation.note !== undefined && observation.note.length > 500)
      ) {
        throw new TypeError(
          `field ${field.id} has an invalid scouting observation`,
        );
      }
      scoutingIds.add(observation.id);
    }
    if (field.cropQuality !== undefined) {
      assertFieldCropQuality(field.id, field.cropQuality);
    }
  }
}

/** Assert field crop quality. */
function assertFieldCropQuality(
  fieldId: string,
  quality: FieldCropQualityState,
): void {
  if (
    !nonEmpty(quality.cropId) ||
    (quality.standAgeYears !== undefined &&
      !nonNegativeInteger(quality.standAgeYears)) ||
    (quality.curingDays !== undefined &&
      !nonNegativeInteger(quality.curingDays)) ||
    (quality.blightPressure !== undefined &&
      !unitInterval(quality.blightPressure)) ||
    (quality.sugarContentPct !== undefined &&
      !unitInterval(quality.sugarContentPct)) ||
    (quality.tarePct !== undefined && !unitInterval(quality.tarePct)) ||
    (quality.storability !== undefined && !unitInterval(quality.storability))
  ) {
    throw new TypeError(`field ${fieldId} has invalid crop quality state`);
  }
}

/** Assert inventory storage quality. */
function assertInventoryStorageQuality(state: FarmState): void {
  for (const lot of state.inventory) {
    const quality = lot.storageQuality;
    if (quality === undefined) continue;
    assertStorageQuality(`inventory lot ${lot.id}`, quality);
  }
}

/** Assert storage quality. */
function assertStorageQuality(
  label: string,
  quality: InventoryStorageQualityState,
): void {
  if (
    (quality.cropId !== undefined && !nonEmpty(quality.cropId)) ||
    (quality.curingDays !== undefined &&
      !nonNegativeInteger(quality.curingDays)) ||
    (quality.cureElapsedDays !== undefined &&
      !nonNegativeInteger(quality.cureElapsedDays)) ||
    (quality.curedAtOrdinal !== undefined &&
      !nonNegativeInteger(quality.curedAtOrdinal)) ||
    (quality.storability !== undefined && !unitInterval(quality.storability)) ||
    (quality.storageLossPct !== undefined &&
      !unitInterval(quality.storageLossPct)) ||
    (quality.settledLossPct !== undefined &&
      !unitInterval(quality.settledLossPct)) ||
    (quality.sugarContentPct !== undefined &&
      !unitInterval(quality.sugarContentPct)) ||
    (quality.tarePct !== undefined && !unitInterval(quality.tarePct)) ||
    (quality.clampCondition !== undefined &&
      !['protected', 'warm', 'wet', 'frozen'].includes(
        quality.clampCondition,
      )) ||
    (quality.clampHoldDays !== undefined &&
      (!Number.isSafeInteger(quality.clampHoldDays) ||
        quality.clampHoldDays < 10 ||
        quality.clampHoldDays > 30)) ||
    (quality.handlingClass !== undefined &&
      !['grain', 'oilseed', 'root', 'produce', 'forage', 'ornamental'].includes(
        quality.handlingClass,
      )) ||
    (quality.flowerQuality !== undefined &&
      !validFlowerQuality(quality.flowerQuality)) ||
    (quality.lastFlowerDecayOrdinal !== undefined &&
      !nonNegativeInteger(quality.lastFlowerDecayOrdinal)) ||
    (quality.holdingTempC !== undefined &&
      (!Number.isFinite(quality.holdingTempC) ||
        quality.holdingTempC < -30 ||
        quality.holdingTempC > 50)) ||
    (quality.holdingRhPct !== undefined &&
      (!Number.isFinite(quality.holdingRhPct) ||
        quality.holdingRhPct < 0 ||
        quality.holdingRhPct > 100)) ||
    !optionalDate(quality.storedYearIndex, quality.storedDay)
  ) {
    throw new TypeError(`${label} has invalid storage quality state`);
  }
}

/** Assert strip trials. */
function assertStripTrials(
  trials: readonly StripTrialState[] | undefined,
  state: FarmState,
): void {
  if (trials === undefined) return;
  if (!Array.isArray(trials) || trials.length > MAX_ROUND5_ENTRIES) {
    throw new TypeError('stripTrials must be a bounded array');
  }
  const fieldIds = new Set(state.fields.map((field) => field.id));
  const ids = new Set<string>();
  for (const trial of trials) {
    const completed =
      trial.completedYearIndex !== undefined ||
      trial.completedDay !== undefined;
    if (
      !nonEmpty(trial.id) ||
      ids.has(trial.id) ||
      !fieldIds.has(trial.fieldId) ||
      !nonEmpty(trial.cropId) ||
      (trial.varietyId !== undefined && !nonEmpty(trial.varietyId)) ||
      !nonEmpty(trial.treatment) ||
      (trial.controlTreatment !== undefined &&
        !nonEmpty(trial.controlTreatment)) ||
      !(Number.isFinite(trial.stripAcres) && trial.stripAcres > 0) ||
      !isYear(trial.startedYearIndex) ||
      !isDay(trial.startedDay) ||
      !TRIAL_STATUSES.has(trial.status) ||
      (trial.resultYieldPerAcre !== undefined &&
        !nonNegativeFinite(trial.resultYieldPerAcre)) ||
      (trial.resultError !== undefined &&
        !nonNegativeFinite(trial.resultError)) ||
      (trial.seasonsObserved !== undefined &&
        !(
          nonNegativeInteger(trial.seasonsObserved) &&
          trial.seasonsObserved <= 20
        )) ||
      !optionalDate(trial.completedYearIndex, trial.completedDay) ||
      (completed &&
        (!dateAfterOrEqual(
          trial.completedYearIndex,
          trial.completedDay,
          trial.startedYearIndex,
          trial.startedDay,
        ) ||
          trial.completedYearIndex === undefined ||
          trial.completedDay === undefined)) ||
      (trial.status === 'complete' &&
        (trial.resultYieldPerAcre === undefined || !completed))
    ) {
      throw new TypeError(`strip trial ${trial.id} is invalid`);
    }
    ids.add(trial.id);
  }
}

/** Assert marketing plan. */
function assertMarketingPlan(plan: MarketingPlanState | undefined): void {
  if (plan === undefined) return;
  if (
    !nonEmpty(plan.id) ||
    !isYear(plan.createdYearIndex) ||
    !isDay(plan.createdDay) ||
    !PLAN_STATUSES.has(plan.status) ||
    !optionalDate(plan.updatedYearIndex, plan.updatedDay) ||
    !Array.isArray(plan.targets) ||
    plan.targets.length > 30 ||
    (plan.note !== undefined && plan.note.length > 2000)
  ) {
    throw new TypeError('marketing plan is invalid');
  }
  const crops = new Set<string>();
  for (const target of plan.targets) {
    if (
      !nonEmpty(target.cropId) ||
      crops.has(target.cropId) ||
      !(
        Number.isSafeInteger(target.targetPriceCentsPerUnit) &&
        target.targetPriceCentsPerUnit >= 0
      ) ||
      !(
        Number.isFinite(target.plannedSharePct) &&
        target.plannedSharePct >= 0 &&
        target.plannedSharePct <= 100
      ) ||
      (target.plannedQuantity !== undefined &&
        !nonNegativeFinite(target.plannedQuantity)) ||
      (target.soldQuantity !== undefined &&
        !nonNegativeFinite(target.soldQuantity))
    ) {
      throw new TypeError(`marketing plan target ${target.cropId} is invalid`);
    }
    crops.add(target.cropId);
  }
}

/** Assert forecasts. */
function assertForecasts(
  forecasts: readonly ForecastRecordState[] | undefined,
): void {
  if (forecasts === undefined) return;
  if (
    !Array.isArray(forecasts) ||
    forecasts.length > FORECAST_SUBMISSION_LIMIT
  ) {
    throw new TypeError('forecasts must be a bounded array');
  }
  const ids = new Set<string>();
  for (const forecast of forecasts) {
    const resolved =
      forecast.resolvedYearIndex !== undefined ||
      forecast.resolvedDay !== undefined ||
      forecast.realizedValue !== undefined ||
      forecast.error !== undefined;
    if (
      !nonEmpty(forecast.id) ||
      ids.has(forecast.id) ||
      !['price', 'yield', 'weather', 'cash'].includes(forecast.topic) ||
      !nonEmpty(forecast.subjectId) ||
      !isYear(forecast.yearIndex) ||
      !isDay(forecast.day) ||
      !(
        Number.isSafeInteger(forecast.horizonDays) &&
        forecast.horizonDays >= 1 &&
        forecast.horizonDays <= 3650
      ) ||
      !Number.isFinite(forecast.forecastValue) ||
      (forecast.unit !== undefined && !nonEmpty(forecast.unit)) ||
      !optionalDate(forecast.resolvedYearIndex, forecast.resolvedDay) ||
      (forecast.realizedValue !== undefined &&
        !Number.isFinite(forecast.realizedValue)) ||
      (forecast.error !== undefined && !nonNegativeFinite(forecast.error)) ||
      (resolved &&
        (forecast.resolvedYearIndex === undefined ||
          forecast.resolvedDay === undefined ||
          forecast.realizedValue === undefined ||
          forecast.error === undefined))
    ) {
      throw new TypeError(`forecast ${forecast.id} is invalid`);
    }
    ids.add(forecast.id);
  }
}

/** Assert water. */
function assertWater(water: WaterState | undefined, state: FarmState): void {
  if (water === undefined) return;
  const rightIds = new Set<string>();
  for (const right of water.rights ?? []) {
    const permittedField = right.id.startsWith('WR-')
      ? state.fields.find((field) => `WR-${field.id}` === right.id)
      : undefined;
    if (
      !nonEmpty(right.id) ||
      rightIds.has(right.id) ||
      !['well', 'surface', 'reclaimed'].includes(right.sourceType) ||
      !nonNegativeFinite(right.acres) ||
      !nonNegativeFinite(right.annualLimitMl) ||
      !nonNegativeFinite(right.usedMl) ||
      right.usedMl > right.annualLimitMl + 1e-9 ||
      // A right can never cover more acres than the field it permits.
      (permittedField !== undefined &&
        right.acres > permittedField.acres + 1e-9) ||
      (right.priorityYear !== undefined && !isYear(right.priorityYear)) ||
      (right.expiresYearIndex !== undefined && !isYear(right.expiresYearIndex))
    ) {
      throw new TypeError(`water right ${right.id} is invalid`);
    }
    rightIds.add(right.id);
  }
  const wellIds = new Set<string>();
  for (const well of water.wells ?? []) {
    if (
      !nonEmpty(well.id) ||
      wellIds.has(well.id) ||
      (well.waterRightId !== undefined && !nonEmpty(well.waterRightId)) ||
      !(Number.isFinite(well.capacityLpm) && well.capacityLpm > 0) ||
      (well.staticLevelM !== undefined &&
        !nonNegativeFinite(well.staticLevelM)) ||
      (well.pumpingLevelM !== undefined &&
        !nonNegativeFinite(well.pumpingLevelM)) ||
      (well.staticLevelM !== undefined &&
        well.pumpingLevelM !== undefined &&
        well.pumpingLevelM < well.staticLevelM) ||
      (well.pumpEfficiency !== undefined &&
        !unitInterval(well.pumpEfficiency)) ||
      (well.energyKwhPerMl !== undefined &&
        !nonNegativeFinite(well.energyKwhPerMl)) ||
      (well.condition !== undefined &&
        !(
          Number.isFinite(well.condition) &&
          well.condition >= 0 &&
          well.condition <= 100
        )) ||
      !optionalDate(well.lastTestYearIndex, well.lastTestDay)
    ) {
      throw new TypeError(`well ${well.id} is invalid`);
    }
    wellIds.add(well.id);
  }
  const fieldIds = new Set(state.fields.map((field) => field.id));
  const eventIds = new Set<string>();
  const events = water.irrigationEvents ?? [];
  if (events.length > MAX_ROUND5_ENTRIES) {
    throw new TypeError('water.irrigationEvents must be a bounded array');
  }
  for (const event of events) {
    if (
      !nonEmpty(event.id) ||
      eventIds.has(event.id) ||
      !fieldIds.has(event.fieldId) ||
      !isYear(event.yearIndex) ||
      !isDay(event.day) ||
      !nonNegativeFinite(event.volumeMl) ||
      !nonNegativeFinite(event.energyKwh) ||
      !(Number.isSafeInteger(event.costCents) && event.costCents >= 0)
    ) {
      throw new TypeError(`irrigation event ${event.id} is invalid`);
    }
    eventIds.add(event.id);
  }
  if (!optionalDate(water.lastIrrigationYearIndex, water.lastIrrigationDay)) {
    throw new TypeError('water.lastIrrigation date is invalid');
  }
}

/** Assert land auctions. */
function assertLandAuctions(
  auctions: LandAuctionState | undefined,
  state: FarmState,
): void {
  if (auctions === undefined) return;
  const lots = auctions.lots ?? [];
  if (lots.length > MAX_ROUND5_ENTRIES) {
    throw new TypeError('landAuctions.lots must be a bounded array');
  }
  const lotIds = new Set<string>();
  for (const lot of lots) {
    assertAuctionLot(lot, lotIds);
  }
  const leaseIds = new Set(
    (state.leases?.agreements ?? []).map((agreement) => agreement.leaseId),
  );
  const renegotiations = auctions.renegotiations ?? [];
  if (renegotiations.length > MAX_ROUND5_ENTRIES) {
    throw new TypeError('landAuctions.renegotiations must be a bounded array');
  }
  const renegotiationIds = new Set<string>();
  for (const request of renegotiations) {
    assertRenegotiation(request, leaseIds, renegotiationIds);
  }
  if (!optionalDate(auctions.lastAuctionYearIndex, auctions.lastAuctionDay)) {
    throw new TypeError('landAuctions.lastAuction date is invalid');
  }
}

/** Assert auction lot. */
function assertAuctionLot(lot: LandAuctionLotState, lotIds: Set<string>): void {
  if (
    !nonEmpty(lot.id) ||
    lotIds.has(lot.id) ||
    !nonEmpty(lot.parcelId) ||
    !AUCTION_KINDS.has(lot.kind) ||
    !(Number.isFinite(lot.acres) && lot.acres > 0) ||
    !(Number.isSafeInteger(lot.openingBidCents) && lot.openingBidCents >= 0) ||
    (lot.currentBidCents !== undefined &&
      !(
        Number.isSafeInteger(lot.currentBidCents) && lot.currentBidCents >= 0
      )) ||
    (lot.currentBidder !== undefined && !nonEmpty(lot.currentBidder)) ||
    (lot.reservePriceCents !== undefined &&
      !(
        Number.isSafeInteger(lot.reservePriceCents) &&
        lot.reservePriceCents >= 0
      )) ||
    (lot.rentCentsPerAcre !== undefined &&
      !(
        Number.isSafeInteger(lot.rentCentsPerAcre) && lot.rentCentsPerAcre >= 0
      )) ||
    !isYear(lot.opensYearIndex) ||
    !isDay(lot.opensDay) ||
    !isYear(lot.closesYearIndex) ||
    !isDay(lot.closesDay) ||
    !dateAfterOrEqual(
      lot.closesYearIndex,
      lot.closesDay,
      lot.opensYearIndex,
      lot.opensDay,
    ) ||
    !AUCTION_STATUSES.has(lot.status)
  ) {
    throw new TypeError(`land auction lot ${lot.id} is invalid`);
  }
  lotIds.add(lot.id);
}

/** Assert renegotiation. */
function assertRenegotiation(
  request: RentRenegotiationState,
  leaseIds: ReadonlySet<string>,
  ids: Set<string>,
): void {
  const decided =
    request.decidedYearIndex !== undefined || request.decidedDay !== undefined;
  if (
    !nonEmpty(request.id) ||
    ids.has(request.id) ||
    !leaseIds.has(request.leaseId) ||
    !isYear(request.requestedYearIndex) ||
    !isDay(request.requestedDay) ||
    !(
      Number.isSafeInteger(request.currentRentCents) &&
      request.currentRentCents >= 0
    ) ||
    !(
      Number.isSafeInteger(request.proposedRentCents) &&
      request.proposedRentCents >= 0
    ) ||
    !RENEGOTIATION_STATUSES.has(request.status) ||
    !optionalDate(request.decidedYearIndex, request.decidedDay) ||
    !optionalDate(request.decisionDueYearIndex, request.decisionDueDay) ||
    (decided &&
      (request.decidedYearIndex === undefined ||
        request.decidedDay === undefined))
  ) {
    throw new TypeError(`rent renegotiation ${request.id} is invalid`);
  }
  ids.add(request.id);
}

/** Assert dairy sensing state. */
function assertDairySensingState(herds: readonly HerdState[]): void {
  for (const herd of herds) {
    if (
      (herd.milkFatPct !== undefined &&
        !(
          Number.isFinite(herd.milkFatPct) &&
          herd.milkFatPct >= 0 &&
          herd.milkFatPct <= 100
        )) ||
      (herd.milkProteinPct !== undefined &&
        !(
          Number.isFinite(herd.milkProteinPct) &&
          herd.milkProteinPct >= 0 &&
          herd.milkProteinPct <= 100
        )) ||
      !optionalDate(herd.componentTestYearIndex, herd.componentTestDay) ||
      (herd.pickupMisses !== undefined &&
        !(
          Number.isSafeInteger(herd.pickupMisses) &&
          herd.pickupMisses >= 0 &&
          herd.pickupMisses <= 365
        )) ||
      !optionalDate(herd.lastPickupYearIndex, herd.lastPickupDay) ||
      (herd.rebreedingPressure !== undefined &&
        !unitInterval(herd.rebreedingPressure)) ||
      (herd.daysOpen !== undefined &&
        !(
          Number.isSafeInteger(herd.daysOpen) &&
          herd.daysOpen >= 0 &&
          herd.daysOpen <= 3650
        )) ||
      (herd.calvingIntervalDays !== undefined &&
        !(
          Number.isSafeInteger(herd.calvingIntervalDays) &&
          herd.calvingIntervalDays >= 0 &&
          herd.calvingIntervalDays <= 3650
        ))
    ) {
      throw new TypeError(`herd ${herd.id} has invalid dairy sensing state`);
    }
  }
}

/** Assert info network extended state. */
function assertInfoNetworkExtendedState(state: FarmState): void {
  const info = state.extendedSystems?.infoNetwork;
  if (info === undefined) return;
  const subscriptions = info.subscriptions ?? [];
  if (
    !Array.isArray(subscriptions) ||
    subscriptions.length > 32 ||
    subscriptions.some((subscription) => !nonEmpty(subscription))
  ) {
    throw new TypeError(
      'infoNetwork.subscriptions must be a bounded string array',
    );
  }
  if (!optionalDate(info.lastForecastYearIndex, info.lastForecastDay)) {
    throw new TypeError('infoNetwork.lastForecast date is invalid');
  }
  // The rich install list shares the mirror's bounded-array budget: a run that
  // outlives its hardware must prune rather than grow past the seam's cap.
  const installedSensors = info.sensors ?? [];
  if (
    !Array.isArray(installedSensors) ||
    installedSensors.length > MAX_ROUND5_ENTRIES
  ) {
    throw new TypeError('infoNetwork.sensors must be a bounded array');
  }
  const installedSensorIds = new Set<string>();
  for (const sensor of installedSensors) {
    if (
      !nonEmpty(sensor.id) ||
      installedSensorIds.has(sensor.id) ||
      !nonEmpty(sensor.sensorId) ||
      !INSTALLED_SENSOR_KINDS.has(sensor.kind) ||
      (sensor.fieldId !== null && !nonEmpty(sensor.fieldId)) ||
      (sensor.coverageAcres !== null &&
        !nonNegativeFinite(sensor.coverageAcres)) ||
      !isYear(sensor.installedAt?.yearIndex ?? Number.NaN) ||
      !isDay(sensor.installedAt?.day ?? Number.NaN) ||
      !isYear(sensor.expiresYearIndex) ||
      !isDay(sensor.expiresDay) ||
      !(sensor.noiseMultiplier > 0 && sensor.noiseMultiplier <= 1) ||
      !nonNegativeFinite(sensor.costCents)
    ) {
      throw new TypeError(`infoNetwork.sensors entry ${sensor.id} is invalid`);
    }
    installedSensorIds.add(sensor.id);
  }
  const reads = info.adviceReads ?? [];
  if (!Array.isArray(reads) || reads.length > MAX_ADVICE_READS) {
    throw new TypeError('infoNetwork.adviceReads must be a bounded array');
  }
  const scoutingHistory = info.scoutingHistory ?? [];
  if (!Array.isArray(scoutingHistory)) {
    throw new TypeError('infoNetwork.scoutingHistory must be an array');
  }
  const scoutingIds = new Set<string>();
  for (const entry of scoutingHistory) {
    if (
      !nonEmpty(entry.fieldId) ||
      !Array.isArray(entry.records) ||
      entry.records.length > SCOUTING_HISTORY_LIMIT
    ) {
      throw new TypeError('infoNetwork.scoutingHistory entry is invalid');
    }
    for (const record of entry.records) {
      if (
        !nonEmpty(record.id) ||
        scoutingIds.has(record.id) ||
        record.fieldId !== entry.fieldId ||
        typeof record.costCents !== 'number' ||
        !Number.isFinite(record.costCents) ||
        record.costCents < 0 ||
        !Number.isFinite(record.ownerHours) ||
        record.ownerHours < 0 ||
        !Number.isFinite(record.noiseMultiplier) ||
        record.noiseMultiplier < 0
      ) {
        throw new TypeError(
          'infoNetwork.scoutingHistory contains an invalid or duplicate scouting record',
        );
      }
      scoutingIds.add(record.id);
    }
  }
  const readIds = new Set<string>();
  for (const read of reads) {
    // The published read id is the only stable seam the Night sweep can key
    // on; a duplicate must fail closed rather than shadow an earlier read.
    if (readIds.has(read.id)) {
      throw new TypeError('infoNetwork.adviceReads repeats a read id');
    }
    readIds.add(read.id);
    if (
      !nonEmpty(read.id) ||
      !nonEmpty(read.sourceId) ||
      !nonEmpty(read.topic) ||
      !Number.isFinite(read.value) ||
      !Number.isFinite(read.errorBand) ||
      read.errorBand < 0 ||
      (read.minTempC !== undefined &&
        (!Number.isFinite(read.minTempC) ||
          read.minTempC < -100 ||
          read.minTempC > 70)) ||
      (read.chargedCostCents !== undefined &&
        (!Number.isSafeInteger(read.chargedCostCents) ||
          read.chargedCostCents < 0)) ||
      (read.deliveredLagDays !== undefined &&
        (!Number.isSafeInteger(read.deliveredLagDays) ||
          read.deliveredLagDays < 0)) ||
      !validInfoDate(read.observedAt.yearIndex, read.observedAt.day) ||
      !validInfoDate(read.expiresAt.yearIndex, read.expiresAt.day) ||
      (read.recommendation !== undefined &&
        !validEquipmentRecommendation(read.recommendation))
    ) {
      throw new TypeError('infoNetwork.adviceReads entry is invalid');
    }
  }
}

/** Validates the persisted dealer equipment recommendation shape. */
function validEquipmentRecommendation(recommendation: {
  readonly equipmentId?: unknown;
  readonly newOrUsed?: unknown;
  readonly confidence?: unknown;
  readonly enablingTool?: unknown;
  readonly matchedCapabilities?: unknown;
}): boolean {
  return (
    nonEmpty(recommendation.equipmentId) &&
    (recommendation.newOrUsed === 'new' ||
      recommendation.newOrUsed === 'used') &&
    typeof recommendation.confidence === 'number' &&
    Number.isFinite(recommendation.confidence) &&
    recommendation.confidence >= 0 &&
    recommendation.confidence <= 1 &&
    recommendation.enablingTool === 'buy_machine' &&
    (recommendation.matchedCapabilities === undefined ||
      (Array.isArray(recommendation.matchedCapabilities) &&
        recommendation.matchedCapabilities.every((capability) =>
          nonEmpty(capability),
        )))
  );
}

/** Validates a bounded crop-calendar date used by advice reads. */
function validInfoDate(yearIndex: number, day: number): boolean {
  return (
    Number.isSafeInteger(yearIndex) &&
    yearIndex >= 0 &&
    Number.isSafeInteger(day) &&
    day >= 1 &&
    day <= 365
  );
}

/** Validates a persisted ornamental quality snapshot against the flower bounds. */
function validFlowerQuality(quality: FlowerQualityState): boolean {
  return (
    isFlowerGrade(quality.grade) &&
    percent(quality.turgorPct) &&
    percent(quality.damagePct) &&
    Number.isFinite(quality.stemLengthCm) &&
    quality.stemLengthCm > 0 &&
    Number.isFinite(quality.bloomCount) &&
    quality.bloomCount > 0 &&
    Number.isFinite(quality.initialVaseLifeDays) &&
    quality.initialVaseLifeDays > 0 &&
    Number.isFinite(quality.remainingVaseLifeDays) &&
    quality.remainingVaseLifeDays >= 0
  );
}

/** True for a finite percentage in 0..100. */
function percent(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

/** Optional date. */
function optionalDate(
  yearIndex: number | undefined,
  day: number | undefined,
): boolean {
  if (yearIndex === undefined && day === undefined) return true;
  return (
    yearIndex !== undefined &&
    day !== undefined &&
    isYear(yearIndex) &&
    isDay(day)
  );
}

/** Date after or equal. */
function dateAfterOrEqual(
  laterYear: number | undefined,
  laterDay: number | undefined,
  earlierYear: number,
  earlierDay: number,
): boolean {
  if (laterYear === undefined || laterDay === undefined) return false;
  return (
    laterYear > earlierYear ||
    (laterYear === earlierYear && laterDay >= earlierDay)
  );
}

/** Non empty. */
function nonEmpty(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Is year. */
function isYear(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Is day. */
function isDay(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= 365;
}

/** Non negative integer. */
function nonNegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Non negative finite. */
function nonNegativeFinite(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/** Unit interval. */
function unitInterval(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}
