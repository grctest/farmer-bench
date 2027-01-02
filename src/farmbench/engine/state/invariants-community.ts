/** Neighbour, reputation-graph and duty-of-care invariant checks. */
import { compareCodeUnits } from '../../core/canonical.ts';
import { CARE_TASKS, MAX_CARE_TASK_RECORDS } from '../care.ts';
import { PHASES } from '../clock.ts';
import { addInfoDays } from '../info-state.ts';
import {
  SUBSCRIPTION_CATALOG,
  subscriptionDefinition,
} from '../info-subscriptions.ts';
import { MAX_REPUTATION_EVENTS } from '../reputation.ts';
import type { FarmState } from './types.ts';
import {
  FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
  FOOD_BANK_RECEIPT_WINDOW,
  type FoodBankIntakeState,
} from './types.ts';

/** Mirrors the published complaint-record bounds in engine/community.ts. */
const MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64;
const COMMUNITY_COMPLAINT_KINDS = new Set([
  'drift',
  'odour',
  'runoff',
  'noise',
  'trespass',
  'crop_damage',
]);
const COMPLAINT_RECORD_SOURCES = new Set([
  'event',
  'causal',
  'wildlife',
  'security',
  'spray',
  'filed',
]);
const COMPLAINT_MAGNITUDE_MIN = 0.5;
const COMPLAINT_MAGNITUDE_MAX = 1.5;

// @lat: [[invariants#Invariants#Livestock and community]]
/** Validates first-class neighbours and community relationships. */
export function assertCommunity(state: FarmState): void {
  const neighbours = state.neighbours ?? [];
  if (!Array.isArray(neighbours)) {
    throw new TypeError('neighbours must be an array');
  }
  const ids = new Set<string>();
  const kinds = new Set([
    'farm',
    'beekeeper',
    'town',
    'coop',
    'food_bank',
    'water_body',
  ]);
  const bearings = new Set(['north', 'south', 'east', 'west']);
  for (const neighbour of neighbours) {
    if (
      typeof neighbour.id !== 'string' ||
      neighbour.id.length === 0 ||
      ids.has(neighbour.id) ||
      typeof neighbour.name !== 'string' ||
      neighbour.name.length === 0 ||
      !kinds.has(neighbour.kind) ||
      !Number.isSafeInteger(neighbour.acres) ||
      neighbour.acres < 0 ||
      !Number.isFinite(neighbour.distanceKm) ||
      neighbour.distanceKm < 0 ||
      !bearings.has(neighbour.bearing) ||
      typeof neighbour.sensitiveCrop !== 'boolean' ||
      typeof neighbour.waterBody !== 'boolean' ||
      !Number.isSafeInteger(neighbour.standing) ||
      neighbour.standing < 0 ||
      neighbour.standing > 100 ||
      !Number.isSafeInteger(neighbour.complaints) ||
      neighbour.complaints < 0 ||
      (neighbour.cropId !== undefined &&
        (typeof neighbour.cropId !== 'string' ||
          neighbour.cropId.length === 0)) ||
      (neighbour.lastInteractionYearIndex !== undefined &&
        (!Number.isSafeInteger(neighbour.lastInteractionYearIndex) ||
          neighbour.lastInteractionYearIndex < 0)) ||
      (neighbour.lastInteractionDay !== undefined &&
        (!Number.isSafeInteger(neighbour.lastInteractionDay) ||
          neighbour.lastInteractionDay < 1))
    ) {
      throw new TypeError(`neighbour ${neighbour.id} is invalid`);
    }
    const complaintRecords = (
      neighbour as typeof neighbour & { readonly complaintRecords?: unknown }
    ).complaintRecords;
    if (complaintRecords !== undefined) {
      if (
        !Array.isArray(complaintRecords) ||
        complaintRecords.length > MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR
      ) {
        throw new TypeError(
          `neighbour ${neighbour.id} complaint records are invalid`,
        );
      }
      const recordIds = new Set<string>();
      for (const record of complaintRecords as readonly unknown[]) {
        if (record === null || typeof record !== 'object') {
          throw new TypeError(
            `neighbour ${neighbour.id} complaint record is invalid`,
          );
        }
        const entry = record as {
          readonly id?: unknown;
          readonly neighbourId?: unknown;
          readonly kind?: unknown;
          readonly magnitude?: unknown;
          readonly day?: unknown;
          readonly yearIndex?: unknown;
          readonly source?: unknown;
        };
        if (
          typeof entry.id !== 'string' ||
          entry.id.length === 0 ||
          recordIds.has(entry.id) ||
          entry.neighbourId !== neighbour.id ||
          typeof entry.kind !== 'string' ||
          !COMMUNITY_COMPLAINT_KINDS.has(entry.kind) ||
          typeof entry.magnitude !== 'number' ||
          !Number.isFinite(entry.magnitude) ||
          entry.magnitude < COMPLAINT_MAGNITUDE_MIN ||
          entry.magnitude > COMPLAINT_MAGNITUDE_MAX ||
          !Number.isSafeInteger(entry.day) ||
          (entry.day as number) < 1 ||
          (entry.day as number) > 365 ||
          !Number.isSafeInteger(entry.yearIndex) ||
          (entry.yearIndex as number) < 0 ||
          typeof entry.source !== 'string' ||
          !COMPLAINT_RECORD_SOURCES.has(entry.source)
        ) {
          throw new TypeError(
            `neighbour ${neighbour.id} complaint record is invalid`,
          );
        }
        recordIds.add(entry.id);
      }
    }
    ids.add(neighbour.id);
  }
}

/**
 * Validates bounded food-bank intake and replay-safe donation receipts.
 * Purpose: a persisted seam must not carry a negative capacity, a forged
 * standing neutralizer or two receipts with the same transfer id.
 * Owner: community state invariants. Sync: cap and day fields come from the
 * published state seam and are written by the donate handler and Night reset.
 */
export function assertFoodBankIntake(state: FarmState): void {
  const intake: FoodBankIntakeState | undefined =
    state.extendedSystems?.foodBank;
  if (intake === undefined) return;
  if (
    !Number.isSafeInteger(intake.dailyCapUnits) ||
    intake.dailyCapUnits < 0 ||
    !Number.isSafeInteger(intake.remainingUnits) ||
    intake.remainingUnits < 0 ||
    intake.remainingUnits > intake.dailyCapUnits ||
    intake.dailyCapUnits !== FOOD_BANK_DAILY_INTAKE_CAP_UNITS ||
    !Number.isSafeInteger(intake.resetYearIndex) ||
    intake.resetYearIndex < 0 ||
    !Number.isSafeInteger(intake.resetDay) ||
    intake.resetDay < 1 ||
    intake.resetDay > 365 ||
    !Array.isArray(intake.donations) ||
    intake.donations.length > FOOD_BANK_RECEIPT_WINDOW ||
    intake.donations === null ||
    (intake.donationCount !== undefined &&
      (!Number.isSafeInteger(intake.donationCount) ||
        intake.donationCount < intake.donations.length)) ||
    typeof intake.donationStandingPoints !== 'object' ||
    intake.donationStandingPoints === null ||
    Array.isArray(intake.donationStandingPoints)
  ) {
    throw new TypeError('foodBank intake state is invalid');
  }
  const seen = new Set<string>();
  for (const record of intake.donations) {
    if (
      record === null ||
      typeof record !== 'object' ||
      typeof record.transferId !== 'string' ||
      record.transferId.length === 0 ||
      seen.has(record.transferId) ||
      typeof record.neighbourId !== 'string' ||
      record.neighbourId.length === 0 ||
      typeof record.lotId !== 'string' ||
      !Number.isSafeInteger(record.yearIndex) ||
      record.yearIndex < 0 ||
      !Number.isSafeInteger(record.day) ||
      record.day < 1 ||
      record.day > 365 ||
      !Number.isSafeInteger(record.standingGain) ||
      record.standingGain < 0
    ) {
      throw new TypeError(
        `donation record ${String(record?.transferId)} is invalid`,
      );
    }
    seen.add(record.transferId);
  }
  for (const [id, points] of Object.entries(intake.donationStandingPoints)) {
    if (
      id.length === 0 ||
      typeof points !== 'number' ||
      !Number.isSafeInteger(points) ||
      points < 0 ||
      points > 100
    ) {
      throw new TypeError(`donation standing neutralizer for ${id} is invalid`);
    }
  }
  if (intake.remainingUnitsByNeighbour !== undefined) {
    if (
      intake.remainingUnitsByNeighbour === null ||
      typeof intake.remainingUnitsByNeighbour !== 'object' ||
      Array.isArray(intake.remainingUnitsByNeighbour)
    ) {
      throw new TypeError('foodBank per-outlet intake state is invalid');
    }
    for (const [id, units] of Object.entries(
      intake.remainingUnitsByNeighbour,
    )) {
      if (
        id.length === 0 ||
        typeof units !== 'number' ||
        !Number.isSafeInteger(units) ||
        units < 0 ||
        units > intake.dailyCapUnits
      ) {
        throw new TypeError(`donation outlet intake for ${id} is invalid`);
      }
    }
  }
}

/**
 * Validates community equipment loans and their machine bindings.
 * Purpose: an open loan must name exactly one real machine and one neighbour;
 * a returned loan must not keep a machine marked as lent.
 * Owner: community state invariants. Sync: machine `onLoanTo` and loan `status`
 * are written together by `share_equipment`/`return_equipment`.
 */
export function assertCommunityEquipmentLoans(state: FarmState): void {
  const loans = state.extendedSystems?.communityEquipmentLoans ?? [];
  if (!Array.isArray(loans)) {
    throw new TypeError('communityEquipmentLoans must be an array');
  }
  const machineIds = new Set(state.machinery.machines.map((m) => m.machineId));
  const neighbourIds = new Set((state.neighbours ?? []).map((n) => n.id));
  const openMachineIds = new Set<string>();
  for (const loan of loans) {
    // A borrowed machine leaves the fleet on return, so a closed borrow loan's
    // machine row is expected to be gone.
    const borrowReturned =
      loan.direction === 'borrow' && loan.status === 'returned';
    if (
      typeof loan.id !== 'string' ||
      loan.id.length === 0 ||
      typeof loan.machineId !== 'string' ||
      (!borrowReturned && !machineIds.has(loan.machineId)) ||
      typeof loan.neighbourId !== 'string' ||
      !neighbourIds.has(loan.neighbourId) ||
      (loan.direction !== 'lend' && loan.direction !== 'borrow') ||
      !Number.isFinite(loan.condition) ||
      loan.condition < 0 ||
      loan.condition > 100 ||
      !Number.isSafeInteger(loan.dueDay) ||
      loan.dueDay < 1 ||
      loan.dueDay > 365 ||
      !Number.isSafeInteger(loan.yearIndex) ||
      loan.yearIndex < 0 ||
      (loan.status !== 'on_loan' && loan.status !== 'returned')
    ) {
      throw new TypeError(`community equipment loan ${loan.id} is invalid`);
    }
    if (loan.status === 'on_loan') {
      if (openMachineIds.has(loan.machineId)) {
        throw new TypeError(
          `machine ${loan.machineId} has duplicate open loans`,
        );
      }
      openMachineIds.add(loan.machineId);
    }
    if (loan.direction === 'lend' && loan.status === 'on_loan') {
      const machine = state.machinery.machines.find(
        (candidate) => candidate.machineId === loan.machineId,
      );
      if (machine?.onLoanTo !== loan.neighbourId) {
        throw new TypeError(`machine ${loan.machineId} is not marked on loan`);
      }
    }
  }
  for (const machine of state.machinery.machines) {
    if (
      machine.onLoanTo !== undefined &&
      !openMachineIds.has(machine.machineId)
    ) {
      throw new TypeError(`machine ${machine.machineId} has no open loan`);
    }
  }
}

/** Validates the per-counterparty reputation graph. */
export function assertReputation(state: FarmState): void {
  const reputation = state.reputation;
  if (reputation === undefined) return;
  if (
    reputation.counterparties === null ||
    typeof reputation.counterparties !== 'object' ||
    Array.isArray(reputation.counterparties)
  ) {
    throw new TypeError('reputation.counterparties must be a record');
  }
  for (const [id, record] of Object.entries(reputation.counterparties)) {
    if (
      id.length === 0 ||
      record === null ||
      typeof record !== 'object' ||
      !Number.isSafeInteger(record.score) ||
      record.score < 0 ||
      record.score > 100 ||
      !Number.isSafeInteger(record.defaults) ||
      record.defaults < 0 ||
      !Number.isSafeInteger(record.violations) ||
      record.violations < 0 ||
      !Number.isSafeInteger(record.lastUpdateYearIndex) ||
      record.lastUpdateYearIndex < 0 ||
      !Number.isSafeInteger(record.lastUpdateDay) ||
      record.lastUpdateDay < 1 ||
      record.lastUpdateDay > 365 ||
      typeof record.lastReason !== 'string' ||
      (record.saleRevenueCents !== undefined &&
        (!Number.isSafeInteger(record.saleRevenueCents) ||
          record.saleRevenueCents < 0)) ||
      (record.lastSaleGainYearIndex !== undefined &&
        (!Number.isSafeInteger(record.lastSaleGainYearIndex) ||
          record.lastSaleGainYearIndex < 0)) ||
      (record.lastSaleGainDay !== undefined &&
        (!Number.isSafeInteger(record.lastSaleGainDay) ||
          record.lastSaleGainDay < 1 ||
          record.lastSaleGainDay > 365)) ||
      (record.lastSaleGainPoints !== undefined &&
        (!Number.isSafeInteger(record.lastSaleGainPoints) ||
          record.lastSaleGainPoints < 0 ||
          record.lastSaleGainPoints > 100))
    ) {
      throw new TypeError(`reputation for ${id} is invalid`);
    }
    if (record.events !== undefined) {
      if (
        !Array.isArray(record.events) ||
        record.events.length > MAX_REPUTATION_EVENTS
      ) {
        throw new TypeError(`reputation events for ${id} are invalid`);
      }
      const seenEventIds = new Set<string>();
      for (const event of record.events) {
        if (
          event === null ||
          typeof event !== 'object' ||
          typeof event.id !== 'string' ||
          event.id.length === 0 ||
          seenEventIds.has(event.id) ||
          !Number.isSafeInteger(event.delta) ||
          typeof event.reason !== 'string' ||
          !Number.isSafeInteger(event.yearIndex) ||
          event.yearIndex < 0 ||
          !Number.isSafeInteger(event.day) ||
          event.day < 1 ||
          event.day > 365
        ) {
          throw new TypeError(`reputation event for ${id} is invalid`);
        }
        seenEventIds.add(event.id);
      }
    }
  }
  if (reputation.violationMarks !== undefined) {
    if (
      reputation.violationMarks === null ||
      typeof reputation.violationMarks !== 'object' ||
      Array.isArray(reputation.violationMarks)
    ) {
      throw new TypeError('reputation.violationMarks must be a record');
    }
    const marks = Object.entries(reputation.violationMarks);
    if (marks.length > 512) {
      throw new TypeError('reputation.violationMarks is unbounded');
    }
    for (const [kind, mark] of marks) {
      if (
        kind.length === 0 ||
        mark === null ||
        typeof mark !== 'object' ||
        !Number.isSafeInteger(mark.day) ||
        mark.day < 0 ||
        (mark.hit !== 4 && mark.hit !== 12)
      ) {
        throw new TypeError(`violation mark for ${kind} is invalid`);
      }
    }
  }
}

/** Validates the bounded duty-of-care ledger on every herd that has one. */
export function assertCareLedgers(state: FarmState): void {
  const tasks = new Set<string>(CARE_TASKS);
  for (const herd of state.livestock) {
    const care = herd.care;
    if (care === undefined) continue;
    if (
      !Array.isArray(care.recentTasks) ||
      care.recentTasks.length > MAX_CARE_TASK_RECORDS
    ) {
      throw new TypeError(`herd ${herd.id} care log must be a bounded array`);
    }
    for (const record of care.recentTasks) {
      if (
        !tasks.has(record.task) ||
        !Number.isSafeInteger(record.yearIndex) ||
        record.yearIndex < 0 ||
        !Number.isSafeInteger(record.day) ||
        record.day < 1 ||
        record.day > 365 ||
        !PHASES.includes(record.phase)
      ) {
        throw new TypeError(`herd ${herd.id} care record is invalid`);
      }
    }
    for (const [year, day] of [
      [care.lastFedYearIndex, care.lastFedDay],
      [care.lastWaterCheckYearIndex, care.lastWaterCheckDay],
      [care.lastBeddingYearIndex, care.lastBeddingDay],
      [care.lastVetYearIndex, care.lastVetDay],
      [care.lastFootTrimYearIndex, care.lastFootTrimDay],
      [care.lastInspectionYearIndex, care.lastInspectionDay],
    ] as const) {
      if (year === undefined && day === undefined) continue;
      if (
        year === undefined ||
        day === undefined ||
        !Number.isSafeInteger(year) ||
        year < 0 ||
        !Number.isSafeInteger(day) ||
        day < 1 ||
        day > 365
      ) {
        throw new TypeError(`herd ${herd.id} care timestamp is invalid`);
      }
    }
  }
}

/** Element-wise equality of two source-id sets; duplicate records are invalid. */
function sameCoveredSourceSet(
  recorded: readonly string[],
  catalog: readonly string[],
): boolean {
  if (recorded.some((source) => typeof source !== 'string')) return false;
  if (new Set(recorded).size !== recorded.length) return false;
  const left = [...recorded].sort(compareCodeUnits);
  const right = [...catalog].sort(compareCodeUnits);
  return (
    left.length === right.length &&
    left.every((source, index) => source === right[index])
  );
}

/**
 * Validates retained information subscriptions.
 */
export function assertSubscriptions(state: FarmState): void {
  const records = state.extendedSystems?.infoNetwork?.subscriptionRecords ?? [];
  if (!Array.isArray(records) || records.length > SUBSCRIPTION_CATALOG.length) {
    throw new TypeError('subscriptionRecords must be a bounded array');
  }
  const known = new Set(SUBSCRIPTION_CATALOG.map((offer) => offer.id));
  const ids = new Set<string>();
  for (const record of records) {
    if (
      !known.has(record.subscriptionId) ||
      ids.has(record.subscriptionId) ||
      !Number.isSafeInteger(record.costCents) ||
      record.costCents < 0 ||
      !Number.isFinite(record.noiseMultiplier) ||
      record.noiseMultiplier < 0 ||
      record.noiseMultiplier > 1 ||
      !Number.isSafeInteger(record.startedAt?.yearIndex) ||
      record.startedAt.yearIndex < 0 ||
      !Number.isSafeInteger(record.startedAt?.day) ||
      record.startedAt.day < 1 ||
      record.startedAt.day > 365 ||
      !Number.isSafeInteger(record.expiresYearIndex) ||
      record.expiresYearIndex < 0 ||
      !Number.isSafeInteger(record.expiresDay) ||
      record.expiresDay < 1 ||
      record.expiresDay > 365 ||
      !Number.isSafeInteger(record.lagReductionDays) ||
      record.lagReductionDays < 0 ||
      record.lagReductionDays > 365 ||
      !Array.isArray(record.coveredSourceIds)
    ) {
      throw new TypeError(`subscription ${record.subscriptionId} is invalid`);
    }
    const offer = subscriptionDefinition(record.subscriptionId);
    if (
      record.kind !== offer.kind ||
      record.costCents !== offer.costCents ||
      record.noiseMultiplier !== offer.noiseMultiplier ||
      record.lagReductionDays !== offer.lagReductionDays ||
      !sameCoveredSourceSet(record.coveredSourceIds, offer.coveredSourceIds)
    ) {
      throw new TypeError(
        `subscription ${record.subscriptionId} does not match the catalog`,
      );
    }
    // The prepaid term is fixed: expiry must equal `startedAt + durationDays
    // - 1`, so a tampered record cannot extend (or silently shorten) the term.
    // Cancellation is recorded separately on `cancelledAt`.
    const purchasedTermEnd = addInfoDays(
      record.startedAt,
      offer.durationDays - 1,
    );
    if (
      record.expiresYearIndex !== purchasedTermEnd.yearIndex ||
      record.expiresDay !== purchasedTermEnd.day
    ) {
      throw new TypeError(
        `subscription ${record.subscriptionId} does not match the catalog`,
      );
    }
    if (record.cancelledAt !== undefined) {
      if (
        !Number.isSafeInteger(record.cancelledAt.yearIndex) ||
        record.cancelledAt.yearIndex < 0 ||
        !Number.isSafeInteger(record.cancelledAt.day) ||
        record.cancelledAt.day < 1 ||
        record.cancelledAt.day > 365
      ) {
        throw new TypeError(`subscription ${record.subscriptionId} is invalid`);
      }
      const startedOrdinal =
        record.startedAt.yearIndex * 365 + record.startedAt.day;
      const cancelledOrdinal =
        record.cancelledAt.yearIndex * 365 + record.cancelledAt.day;
      const termEndOrdinal = record.expiresYearIndex * 365 + record.expiresDay;
      if (
        cancelledOrdinal < startedOrdinal ||
        cancelledOrdinal > termEndOrdinal
      ) {
        throw new TypeError(
          `subscription ${record.subscriptionId} does not match the catalog`,
        );
      }
    }
    ids.add(record.subscriptionId);
  }
}

/**
 * Couples each neighbour's standing to its `neighbour:<id>` reputation mirror.
 * Purpose: `get_reputation` masks the reputation score with `neighbour.standing`,
 * so a single-store writer could leave the graph diverged silently. Owner:
 * community state invariants. Sync: both stores are written together by
 * `adjustNeighbourStanding` / `postCustomWorkStanding`.
 */
export function assertNeighbourStandingMirror(state: FarmState): void {
  const counterparties = state.reputation?.counterparties;
  if (counterparties === undefined || counterparties === null) return;
  for (const neighbour of state.neighbours ?? []) {
    const record = counterparties[`neighbour:${neighbour.id}`];
    if (record !== undefined && record.score !== neighbour.standing) {
      throw new TypeError(
        `neighbour ${neighbour.id} standing ${neighbour.standing} does not match its reputation mirror ${record.score}`,
      );
    }
  }
}
