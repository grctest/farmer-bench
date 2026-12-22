/** Livestock and apiary depth invariants: husbandry fields, colony condition and pollination contracts. */
import { POLLINATION_BOOKING_FEE_SHARE } from '../apiary-booking-fee.ts';
import { assertHousingInvariants } from '../housing.ts';
import { MAX_SOW_HEAD, WORKING_DOG_CAP } from '../livestock-constants.ts';
import { MAX_HERD_VACCINATIONS } from '../livestock-disease.ts';
import { HERD_MOVEMENT_CAP } from '../livestock-movements.ts';
import { MAX_COPPER_DOSE_STAMPS } from '../livestock-nutrition.ts';
import type { FarmState } from './types.ts';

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

/** Validates bounded vaccination records: dates, efficacy and expiry order. */
function assertVaccinationRecords(herd: FarmState['livestock'][number]): void {
  const records = herd.vaccinations ?? [];
  if (records.length > MAX_HERD_VACCINATIONS) {
    throw new TypeError(`herd ${herd.id} has too many vaccination records`);
  }
  for (const record of records) {
    const issuedAbsoluteDay = record.yearIndex * 365 + record.day;
    const expiresAbsoluteDay =
      record.expiresYearIndex * 365 + record.expiresDay;
    if (
      typeof record.pathogen !== 'string' ||
      record.pathogen.length === 0 ||
      !validOptionalDate(record.yearIndex, record.day) ||
      !validOptionalDate(record.expiresYearIndex, record.expiresDay) ||
      expiresAbsoluteDay < issuedAbsoluteDay ||
      (record.efficacy !== undefined &&
        (!Number.isFinite(record.efficacy) ||
          record.efficacy < 0 ||
          record.efficacy > 1))
    ) {
      throw new TypeError(`herd ${herd.id} has an invalid vaccination record`);
    }
  }
}

/** Structural caps mirrored from the herd writers (kept local to avoid cross-domain imports). */
const MAX_HERD_CONDITION_HISTORY = 14;
const MAX_HERD_PRODUCT_BUCKETS = 64;

/**
 * Validates the recently added milking, wage and stamp seams on a herd.
 * Every check is structural: absent optional fields stay valid, while a
 * present field must be a bounded value the writers can actually produce.
 */
function assertHerdMilkingAndStamps(
  herd: FarmState['livestock'][number],
): void {
  // A day ordinal is `yearIndex * 365 + day`, so it is always >= 1; the wage
  // marker records the herd-day already paid, never 0 or a fraction.
  if (
    herd.milkingWagePaidOrdinal !== undefined &&
    (!Number.isSafeInteger(herd.milkingWagePaidOrdinal) ||
      herd.milkingWagePaidOrdinal < 1)
  ) {
    throw new TypeError(
      `herd ${herd.id} milkingWagePaidOrdinal must be a positive day ordinal`,
    );
  }
  if (
    herd.lastMilkingOrdinal !== undefined &&
    (!Number.isSafeInteger(herd.lastMilkingOrdinal) ||
      herd.lastMilkingOrdinal < 1)
  ) {
    throw new TypeError(
      `herd ${herd.id} lastMilkingOrdinal must be a positive day ordinal`,
    );
  }
  if (!validOptionalDate(herd.lastGrazeYearIndex, herd.lastGrazeDay)) {
    throw new TypeError(
      `herd ${herd.id} lastGrazeYearIndex/lastGrazeDay stamps are invalid`,
    );
  }
  if (
    (herd.milkingsPerDay !== undefined &&
      herd.milkingsPerDay !== 2 &&
      herd.milkingsPerDay !== 3) ||
    (herd.missedMilkings !== undefined &&
      (!Number.isSafeInteger(herd.missedMilkings) ||
        herd.missedMilkings < 0)) ||
    (herd.milkingsToday !== undefined &&
      (!Number.isSafeInteger(herd.milkingsToday) || herd.milkingsToday < 0)) ||
    (herd.milkingQueued !== undefined &&
      typeof herd.milkingQueued !== 'boolean') ||
    (herd.bulkTankUsedL !== undefined &&
      (!Number.isFinite(herd.bulkTankUsedL) || herd.bulkTankUsedL < 0)) ||
    (herd.tankTempC !== undefined &&
      (!Number.isFinite(herd.tankTempC) ||
        herd.tankTempC < -50 ||
        herd.tankTempC > 100)) ||
    (herd.milkingParlorMachineId !== undefined &&
      (typeof herd.milkingParlorMachineId !== 'string' ||
        herd.milkingParlorMachineId.trim().length === 0)) ||
    (herd.tankMachineId !== undefined &&
      (typeof herd.tankMachineId !== 'string' ||
        herd.tankMachineId.trim().length === 0)) ||
    (herd.lactationDay !== undefined &&
      (!Number.isSafeInteger(herd.lactationDay) || herd.lactationDay < 0)) ||
    (herd.scc !== undefined && (!Number.isFinite(herd.scc) || herd.scc < 0)) ||
    (herd.mastitis !== undefined &&
      (!Number.isSafeInteger(herd.mastitis) || herd.mastitis < 0)) ||
    (herd.antibioticScreenPositive !== undefined &&
      typeof herd.antibioticScreenPositive !== 'boolean') ||
    (herd.milkHoldUntilTick !== undefined &&
      (!Number.isSafeInteger(herd.milkHoldUntilTick) ||
        herd.milkHoldUntilTick < 0))
  ) {
    throw new TypeError(`herd ${herd.id} has invalid milking state`);
  }
  if (
    !validOptionalDate(herd.lastFarrowingYearIndex, herd.lastFarrowingDay) ||
    !validOptionalDate(herd.fedTMRUntilYear, herd.fedTMRUntilDay) ||
    !validOptionalDate(herd.lastMilkYear, herd.lastMilkDay) ||
    (herd.woolLastShearYearIndex !== undefined &&
      (!Number.isSafeInteger(herd.woolLastShearYearIndex) ||
        herd.woolLastShearYearIndex < 0))
  ) {
    throw new TypeError(`herd ${herd.id} has invalid dated stamps`);
  }
  if (
    (herd.housing !== undefined &&
      herd.housing !== 'confined' &&
      herd.housing !== 'range') ||
    (herd.workingAnimal !== undefined &&
      typeof herd.workingAnimal !== 'boolean')
  ) {
    throw new TypeError(`herd ${herd.id} has invalid housing/working flags`);
  }
  const yard = herd.yardSiting;
  if (
    yard !== undefined &&
    (typeof yard !== 'object' ||
      yard === null ||
      typeof yard.secured !== 'boolean' ||
      typeof yard.sheltered !== 'boolean' ||
      typeof yard.water !== 'boolean')
  ) {
    throw new TypeError(`herd ${herd.id} has invalid yard siting`);
  }
  const history = herd.conditionScoreHistory;
  if (
    history !== undefined &&
    (!Array.isArray(history) ||
      history.length > MAX_HERD_CONDITION_HISTORY ||
      history.some(
        (score) => !Number.isFinite(score) || score < 1 || score > 5,
      ))
  ) {
    throw new TypeError(`herd ${herd.id} has invalid condition history`);
  }
  const copperStamps = herd.copperDoseStamps;
  if (
    copperStamps !== undefined &&
    (!Array.isArray(copperStamps) ||
      copperStamps.length > MAX_COPPER_DOSE_STAMPS ||
      new Set(copperStamps).size !== copperStamps.length ||
      copperStamps.some(
        (stamp) => typeof stamp !== 'string' || stamp.trim().length === 0,
      ))
  ) {
    throw new TypeError(`herd ${herd.id} has invalid copper dose stamps`);
  }
  const byProduct = herd.productUnitsByProductId;
  if (byProduct !== undefined) {
    if (
      typeof byProduct !== 'object' ||
      byProduct === null ||
      Array.isArray(byProduct) ||
      Object.keys(byProduct).length > MAX_HERD_PRODUCT_BUCKETS
    ) {
      throw new TypeError(`herd ${herd.id} has invalid product buckets`);
    }
    for (const [productId, units] of Object.entries(byProduct)) {
      if (
        productId.trim().length === 0 ||
        !Number.isFinite(units) ||
        units < 0
      ) {
        throw new TypeError(`herd ${herd.id} has invalid product buckets`);
      }
    }
  }
  if (
    (herd.litterAccumulator !== undefined &&
      (!Number.isFinite(herd.litterAccumulator) ||
        herd.litterAccumulator < 0 ||
        herd.litterAccumulator > 1)) ||
    (herd.ventilationAirflowHours !== undefined &&
      (!Number.isFinite(herd.ventilationAirflowHours) ||
        herd.ventilationAirflowHours < 0)) ||
    (herd.newbornHead !== undefined &&
      (!Number.isSafeInteger(herd.newbornHead) || herd.newbornHead < 0)) ||
    (herd.avgWeightKg !== undefined &&
      (!Number.isFinite(herd.avgWeightKg) ||
        herd.avgWeightKg < 0 ||
        herd.avgWeightKg > 5_000)) ||
    (herd.daysSinceBirth !== undefined &&
      (!Number.isSafeInteger(herd.daysSinceBirth) ||
        herd.daysSinceBirth < 0)) ||
    (herd.ageDays !== undefined &&
      (!Number.isFinite(herd.ageDays) || herd.ageDays < 0)) ||
    (herd.sireId !== undefined && herd.sireId.trim().length === 0) ||
    (herd.damId !== undefined && herd.damId.trim().length === 0)
  ) {
    throw new TypeError(`herd ${herd.id} has invalid scalar seam values`);
  }
  const projection = herd.sireGrowthProjection;
  if (
    projection !== undefined &&
    (!Number.isFinite(projection.multiplier) ||
      projection.multiplier < 0 ||
      !Number.isSafeInteger(projection.daysToMarket) ||
      projection.daysToMarket < 0 ||
      !Number.isSafeInteger(projection.valueCents) ||
      projection.valueCents < 0)
  ) {
    throw new TypeError(`herd ${herd.id} has invalid growth projection`);
  }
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
        (herd.waterQuality.troughSpaces !== undefined &&
          (!Number.isSafeInteger(herd.waterQuality.troughSpaces) ||
            herd.waterQuality.troughSpaces < 0)) ||
        (herd.waterQuality.flowLpm !== undefined &&
          (!Number.isFinite(herd.waterQuality.flowLpm) ||
            herd.waterQuality.flowLpm < 0)) ||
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
  if (
    (herd.shelterKind !== undefined &&
      herd.shelterKind !== 'open' &&
      herd.shelterKind !== 'windbreak' &&
      herd.shelterKind !== 'shelter' &&
      herd.shelterKind !== 'barn') ||
    (herd.lambingKitReady !== undefined &&
      typeof herd.lambingKitReady !== 'boolean')
  ) {
    throw new TypeError(`herd ${herd.id} has invalid shelter/lambing seam`);
  }
  const movements = herd.movements ?? [];
  if (!Array.isArray(movements) || movements.length > HERD_MOVEMENT_CAP) {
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
      (movement.note !== undefined && movement.note.length > 2_000) ||
      (movement.animalIds !== undefined &&
        (!Array.isArray(movement.animalIds) ||
          movement.animalIds.length > 500 ||
          movement.animalIds.some(
            (id: string) => typeof id !== 'string' || id.trim().length === 0,
          )))
    ) {
      throw new TypeError(`herd ${herd.id} movement ${movement.id} is invalid`);
    }
    movementIds.add(movement.id);
  }
}

// @lat: [[invariants#Invariants#Livestock and community]]
/** Checks livestock counts and condition values for consistency. */
const PREDATOR_IDS = ['coyote', 'fox', 'raptor', 'feral_dog'] as const;
const PREDATOR_CONTROL_IDS = [
  'electric_fence',
  'night_penning',
  'guardian_dog',
  'lighting',
  'trap',
] as const;

// @lat: [[livestock-systems#Livestock systems#Predation and barn hygiene]]
/** Validates bounded predation, disposal and hygiene records. */
export function assertPredationState(state: FarmState): void {
  for (const herd of state.livestock) {
    const seam = herd.predation;
    if (seam === undefined) continue;
    if (seam.events.length > 24 || seam.controls.length > 8) {
      throw new TypeError('predation collections exceed their caps');
    }
    if (
      seam.events.some(
        (event) =>
          !(PREDATOR_IDS as readonly string[]).includes(event.predatorId) ||
          !['kill', 'injury', 'stress'].includes(event.kind) ||
          event.head < 0 ||
          event.day < 1 ||
          event.day > 365,
      )
    ) {
      throw new TypeError('predation event is invalid');
    }
    if (
      seam.controls.some(
        (control) =>
          !(PREDATOR_CONTROL_IDS as readonly string[]).includes(
            control.controlId,
          ) ||
          control.conditionPct < 0 ||
          control.conditionPct > 100,
      )
    ) {
      throw new TypeError('predator control is invalid');
    }
    if (
      seam.disposalMethod !== undefined &&
      !['render', 'compost', 'bury'].includes(seam.disposalMethod)
    ) {
      throw new TypeError('disposal method is unknown');
    }
    if (
      (seam.beddingConditionPct ?? 100) < 0 ||
      (seam.beddingConditionPct ?? 100) > 100 ||
      (seam.pestCount ?? 0) < 0
    ) {
      throw new TypeError('barn hygiene is out of bounds');
    }
    // A walk on an empty herd is a dead guard still claiming deterrence; the
    // nightly kill path and the daily mortality path clear the stamp.
    const walk = seam as typeof seam & {
      guardianWalkYearIndex?: number;
      guardianWalkDay?: number;
    };
    if (
      herd.head === 0 &&
      (walk.guardianWalkDay !== undefined ||
        walk.guardianWalkYearIndex !== undefined)
    ) {
      throw new TypeError('guardian walk stamp on an empty herd is invalid');
    }
    const guardians = seam.guardianHerdIds ?? [];
    if (
      guardians.length > WORKING_DOG_CAP ||
      new Set(guardians).size !== guardians.length ||
      guardians.some((id) => typeof id !== 'string' || id.length === 0)
    ) {
      throw new TypeError('guardian herd references are invalid');
    }
  }
}

// @lat: [[livestock#Livestock and apiary#Poultry lifecycle and hatchery]]
/** Validates a bounded poultry lifecycle seam on each herd that carries one. */
export function assertPoultryState(state: FarmState): void {
  for (const herd of state.livestock) {
    const cycle = herd.poultryCycle;
    if (cycle === undefined) continue;
    if (cycle.batches.length > 12 || cycle.incubatorCapacityEggs < 1) {
      throw new TypeError('poultry cycle exceeds its bounds');
    }
    const ids = new Set(cycle.batches.map((batch) => batch.id));
    if (ids.size !== cycle.batches.length) {
      throw new TypeError('poultry batch ids must be unique');
    }
    if (
      cycle.batches.some(
        (batch) =>
          !['incubating', 'rearing', 'laying', 'finish'].includes(
            batch.phase,
          ) ||
          !['layers', 'broilers'].includes(batch.kind) ||
          batch.eggsSet < 0 ||
          batch.hatched < 0 ||
          batch.birdCount < 0 ||
          batch.hatched > batch.eggsSet ||
          (batch.photoperiodHours !== undefined &&
            (batch.photoperiodHours < 8 || batch.photoperiodHours > 18)),
      )
    ) {
      throw new TypeError('poultry batch is invalid');
    }
    if (cycle.moltCount < 0) {
      throw new TypeError('poultry molt count is negative');
    }
    // A placed broiler cohort is age-tracked: without the herd stamp the
    // ration phase, brooder assessment and cull-class seams are silently
    // skipped, so the seam fails closed instead of drifting.
    if (
      herd.speciesId === 'broiler' &&
      cycle.batches.some(
        (batch) =>
          batch.kind === 'broilers' &&
          (batch.phase === 'rearing' || batch.phase === 'finish') &&
          batch.birdCount > 0,
      ) &&
      (herd.daysSinceBirth === undefined || herd.daysSinceBirth < 0)
    ) {
      throw new TypeError('placed broiler batch requires a herd age stamp');
    }
  }
}

export function assertLivestock(state: FarmState): void {
  assertHousingInvariants(state);
  const scripts = state.extendedSystems?.vetScripts ?? [];
  if (scripts.length > 24) {
    throw new TypeError('vetScripts must be a bounded array');
  }
  const scriptIds = new Set<string>();
  for (const script of scripts) {
    if (
      script.id.length === 0 ||
      scriptIds.has(script.id) ||
      script.herdId.length === 0 ||
      (script.kind !== 'euthanasia' && script.kind !== 'vet_visit') ||
      !validOptionalDate(script.issuedYearIndex, script.issuedDay) ||
      !validOptionalDate(script.validThroughYearIndex, script.validThroughDay)
    ) {
      throw new TypeError(`vet script ${script.id} is invalid`);
    }
    scriptIds.add(script.id);
  }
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
    // The advertised 0-8 sow band is state-derived, never a caller `sows`
    // value: a stamped or hand-edited count above the cap fails closed here.
    if (
      herd.sowHead !== undefined &&
      (!Number.isSafeInteger(herd.sowHead) ||
        herd.sowHead < 0 ||
        herd.sowHead > MAX_SOW_HEAD)
    ) {
      throw new TypeError(
        `herd ${herd.id} sow count must be 0..${MAX_SOW_HEAD}`,
      );
    }
    assertVaccinationRecords(herd);
    assertHerdDepth(herd);
    assertHerdMilkingAndStamps(herd);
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
  const highWater = state.extendedSystems?.apiaryColonyHighWater;
  if (highWater !== undefined) {
    const highestId = state.apiary.reduce((highest, entry) => {
      const match = /^B-(\d+)$/.exec(entry.colony.id);
      const sequence = match?.[1] === undefined ? 0 : Number(match[1]);
      return Number.isSafeInteger(sequence)
        ? Math.max(highest, sequence)
        : highest;
    }, 0);
    if (!Number.isSafeInteger(highWater) || highWater < highestId) {
      throw new TypeError('apiary colony high-water mark is behind live ids');
    }
  }
  const herdHighWater = state.extendedSystems?.herdIdHighWater;
  if (herdHighWater !== undefined) {
    const highestHerdId = [
      ...state.livestock.map((herd) => herd.id),
      ...(state.genetics?.records ?? []).map((record) => record.herdId),
    ].reduce((highest, id) => {
      const match = /^H-(\d+)$/.exec(id);
      const sequence = match?.[1] === undefined ? 0 : Number(match[1]);
      return Number.isSafeInteger(sequence)
        ? Math.max(highest, sequence)
        : highest;
    }, 0);
    if (
      !Number.isSafeInteger(herdHighWater) ||
      herdHighWater < 0 ||
      herdHighWater < highestHerdId
    ) {
      throw new TypeError('herd id high-water mark is behind live ids');
    }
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
        ))) ||
    (apiary.geographyBasis !== undefined &&
      (!Number.isFinite(apiary.geographyBasis.distanceToBloomKm) ||
        apiary.geographyBasis.distanceToBloomKm < 0 ||
        !Number.isFinite(apiary.geographyBasis.waterDistanceKm) ||
        apiary.geographyBasis.waterDistanceKm < 0 ||
        !Number.isFinite(apiary.geographyBasis.shadePct) ||
        apiary.geographyBasis.shadePct < 0 ||
        apiary.geographyBasis.shadePct > 100 ||
        typeof apiary.geographyBasis.windbreak !== 'boolean' ||
        !['landscape_seam', 'catalog_default'].includes(
          apiary.geographyBasis.source,
        ))) ||
    (apiary.forageDearthTicks !== undefined &&
      (!Number.isSafeInteger(apiary.forageDearthTicks) ||
        apiary.forageDearthTicks < 0)) ||
    (apiary.choreCount !== undefined &&
      (!Number.isSafeInteger(apiary.choreCount) || apiary.choreCount < 0)) ||
    (apiary.chorePhaseKey !== undefined &&
      typeof apiary.chorePhaseKey !== 'string') ||
    (apiary.lastHoneyHarvestYearIndex !== undefined &&
      (!Number.isSafeInteger(apiary.lastHoneyHarvestYearIndex) ||
        apiary.lastHoneyHarvestYearIndex < 0)) ||
    (apiary.lastHoneyHarvestDay !== undefined &&
      (!Number.isSafeInteger(apiary.lastHoneyHarvestDay) ||
        apiary.lastHoneyHarvestDay < 1 ||
        apiary.lastHoneyHarvestDay > 365)) ||
    (apiary.lastHoneyHarvestYearIndex === undefined) !==
      (apiary.lastHoneyHarvestDay === undefined)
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

// @lat: [[livestock#Livestock and apiary#Apiary]]
/** Validates pollination contract references and settlement state. */
export function assertApiaryContracts(state: FarmState): void {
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
      !['accepted', 'settled'].includes(contract.status) ||
      (contract.settlementKind !== undefined &&
        !['booking', 'delivery'].includes(contract.settlementKind))
    ) {
      throw new TypeError(`pollination contract ${contract.id} is invalid`);
    }
    for (const colonyId of contract.colonyIds) {
      if (colonyId.length === 0 || selectedColonies.has(colonyId)) {
        throw new TypeError(
          `pollination contract ${contract.id} has an invalid colony`,
        );
      }
      // Accepted contracts must name live colonies: the apiary system
      // reconciles them when a colony is lost. Settled contracts are history
      // and may retain ids of colonies that departed after settlement.
      if (contract.status === 'accepted' && !colonyIds.has(colonyId)) {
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
      const bookingSettlement = Math.round(
        contract.feeCentsPerHive *
          contract.colonyIds.length *
          POLLINATION_BOOKING_FEE_SHARE,
      );
      // Mirrors settlement: a delivery is floored at the booking.
      const expectedSettlement =
        contract.settlementKind === 'booking'
          ? bookingSettlement
          : Math.max(
              bookingSettlement,
              Math.round(
                contract.feeCentsPerHive *
                  (contract.fulfilledColonies ?? -1) *
                  (contract.feeFactor ?? 1),
              ),
            );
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
