/** Validates structural and domain invariants that every persisted farm state must
 * satisfy: the fail-fast gate on every tick and snapshot read, and the single
 * definition of a valid farm. A new optional state seam needs a matching invariant
 * here (or a documented exemption); per-domain files stay free of cross-domain imports. */

import { AsyncLocalStorage } from 'node:async_hooks';
import grainHandlingCatalog from '../../catalog/data/grain-handling.json' with {
  type: 'json',
};
import type { GrainHandlingCatalog } from '../../catalog/grain-handling.ts';
import { FLOWER_CROP_IDS } from '../../catalog/schemas.ts';
import { assertSafeInteger } from '../../core/money.ts';
import { fieldMoaResistance } from '../agronomy.ts';
import { assertBinEntryState } from '../bin-entry.ts';
import { clockAtTick, PHASES } from '../clock.ts';
import {
  LEGACY_NMP_FILING_FEE_CENTS,
  SYNTHETIC_NMP_FILING_FEE_CENTS,
} from '../compliance-constants.ts';
import {
  COOP_CALL_DEFAULT_PREFIX,
  COOP_CALL_PAYABLE_CENTS_PREFIX,
  COOP_CALL_PAYABLE_PREFIX,
  coopCallDebtKey,
} from '../coop-system.ts';
import { grainWeightLbPerBushel, isGrainWeightLot } from '../crop-quality.ts';
import { assertDryingBatchState } from '../drying.ts';
import {
  isFertilizerProductId,
  isNitrogenFertilizerProductId,
} from '../fertilizer.ts';
import { assertHarvestSummaryState } from '../harvest-summary.ts';
import { housingOccupancy } from '../housing.ts';
import { assertInfrastructureState } from '../infrastructure-assets.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../ledger.ts';
import { landMortgageLoanId } from '../lender.ts';
import { FUTURES_MARGIN_CURE_DAYS } from '../market-system.ts';
import { MARKET_CLOSE_HISTORY_LIMIT } from '../markets.ts';
import {
  isMemorySection,
  MEMORY_ARCHIVE_ENTRY_LIMIT,
  MEMORY_ENTRY_CHARACTER_LIMIT,
  MEMORY_SCRATCHPAD_CHARACTER_LIMIT,
  MEMORY_SECTION_CHARACTER_LIMIT,
  MEMORY_SECTION_ENTRY_LIMIT,
  type MemoryState,
} from '../memory.ts';
import {
  assertCoverageInvariants,
  boundAttachmentIds,
  boundMachineIds,
  boundOperatorIds,
  highestWorkOrderSequence,
  WORK_ORDER_OPERATIONS,
  WORK_ORDER_STATUSES,
} from '../scheduler/work-orders.ts';
import { assertSoilState } from '../soil.ts';
import { assertSoilTestRecord } from '../soil-test.ts';
import { MAX_FIELD_SETBACK_M } from '../water-rights.ts';
import {
  assertAdvancedSystemsState,
  flowerCutLedgerError,
} from './invariants-advanced-systems.ts';
import {
  assertCareLedgers,
  assertCommunity,
  assertCommunityEquipmentLoans,
  assertFoodBankIntake,
  assertNeighbourStandingMirror,
  assertReputation,
  assertSubscriptions,
} from './invariants-community.ts';
import {
  assertAdviceState,
  assertAidFilings,
  assertAquacultureState,
  assertCertifications,
  assertConditions,
  assertConsultationState,
  assertCropAnimalCareState,
  assertDelegationState,
  assertDiversifiedState,
  assertDrainageState,
  assertDryerAssetState,
  assertExpansionState,
  assertExtendedSubSeams,
  assertFarmPlanState,
  assertForageState,
  assertGreenhouseState,
  assertGridQualityState,
  assertHarvestLogisticsState,
  assertHarvestLogState,
  assertHerdWorkState,
  assertHistoryAndGradedLots,
  assertImageryState,
  assertIncidentState,
  assertLandEnterpriseState,
  assertLeverageState,
  assertManureStorageState,
  assertMarketRhythmState,
  assertOperationsLogState,
  assertPowerAvailabilityParity,
  assertProgramsState,
  assertScheduledItems,
  assertSecurityState,
  assertShopState,
  assertSprayerHygieneState,
  assertStandingDutiesState,
  assertTillageState,
  assertUpkeepLedgerState,
  assertValueAddedState,
  assertVerificationState,
  assertWaterOpsState,
  assertYardDieselCap,
} from './invariants-extra.ts';
import { assertFoundationSeams } from './invariants-foundation.ts';
import { assertInsuranceState } from './invariants-insurance.ts';
import {
  assertApiaryContracts,
  assertHealthProgrammeConsistency,
  assertLivestock,
  assertPoultryState,
  assertPredationState,
} from './invariants-livestock.ts';
import { assertSensingMarketingWaterState } from './invariants-sensing-marketing-water.ts';
import { assertStandingReloadRoundTrip } from './invariants-standing-reload.ts';
import { assertWasteState } from './invariants-waste.ts';
import {
  assertManureApplicationRecords,
  assertManureManagementPlanState,
  assertManureStorageMassConservation,
} from './manure-invariants.ts';
import type { FarmState } from './types.ts';

export { assertApiaryContracts };

/** Catalog context threaded so validation uses the run's pinned bundle. */
export interface StateInvariantContext {
  readonly grainHandling?: GrainHandlingCatalog;
  /** Catalog parcel feature lists keyed by parcel id, when the catalog is known. */
  readonly parcelFeatures?: Readonly<Record<string, readonly string[]>>;
}

/**
 * Builds the parcel-feature projection the invariant hub checks against the
 * persisted `FieldState.parcelFeatures`. Purpose: keep every catalog-aware
 * caller (dispatcher, facade, scenario) using one shape instead of each
 * constructing its own map.
 */
export function parcelFeatureContext(
  parcels: readonly {
    readonly id: string;
    readonly features: readonly string[];
  }[],
): Readonly<Record<string, readonly string[]>> {
  const context: Record<string, readonly string[]> = {};
  for (const parcel of parcels) context[parcel.id] = parcel.features;
  return context;
}

// @lat: [[design-decisions#Design decisions#Immutable state]]
// @lat: [[invariants#Invariants#Invariant hub]]
// @lat: [[simulation#Simulation core#Farm state and invariants]]
// @lat: [[crops#Crops and soil#Yield and harvest#Harvest summaries]]
/** Rejects state that violates the cheap invariants checked at every phase boundary. */
const STATE_INVARIANT_DOMAINS: readonly {
  readonly domain: string;
  readonly check: (state: FarmState, context?: StateInvariantContext) => void;
}[] = [
  {
    domain: 'schema',
    check: (state) => {
      if (state.schemaVersion !== 1) {
        throw new TypeError('state schemaVersion must be 1');
      }
    },
  },
  { domain: 'clock', check: assertClock },
  { domain: 'unique ids', check: assertUniqueIds },
  { domain: 'machine install seam', check: assertMachineInstallSeam },
  { domain: 'non negative', check: assertNonNegative },
  { domain: 'memory', check: (state) => assertMemoryState(state.memory) },
  { domain: 'finance', check: assertFinance },
  { domain: 'insurance', check: assertInsuranceState },
  { domain: 'land', check: assertLand },
  { domain: 'lease rent obligations', check: assertLeaseRentObligations },
  { domain: 'conditions', check: assertConditions },
  { domain: 'crop animal care', check: assertCropAnimalCareState },
  { domain: 'power availability parity', check: assertPowerAvailabilityParity },
  { domain: 'drainage', check: assertDrainageState },
  { domain: 'history and graded lots', check: assertHistoryAndGradedLots },
  { domain: 'harvest summary', check: assertHarvestSummaryState },
  { domain: 'leverage', check: assertLeverageState },
  { domain: 'diversified', check: assertDiversifiedState },
  { domain: 'expansion', check: assertExpansionState },
  { domain: 'aquaculture', check: assertAquacultureState },
  { domain: 'delegation', check: assertDelegationState },
  { domain: 'farm plan', check: assertFarmPlanState },
  { domain: 'imagery', check: assertImageryState },
  { domain: 'land enterprise', check: assertLandEnterpriseState },
  { domain: 'programs', check: assertProgramsState },
  { domain: 'incident', check: assertIncidentState },
  { domain: 'sprayer hygiene', check: assertSprayerHygieneState },
  { domain: 'standing duties', check: assertStandingDutiesState },
  { domain: 'security', check: assertSecurityState },
  { domain: 'value added', check: assertValueAddedState },
  { domain: 'operations log', check: assertOperationsLogState },
  { domain: 'verification', check: assertVerificationState },
  { domain: 'tillage', check: assertTillageState },
  { domain: 'livestock', check: assertLivestock },
  {
    domain: 'health programme',
    check: assertHealthProgrammeConsistency,
  },
  { domain: 'poultry', check: assertPoultryState },
  { domain: 'predation', check: assertPredationState },
  { domain: 'apiary contracts', check: assertApiaryContracts },
  { domain: 'food safety', check: assertFoodSafetyState },
  { domain: 'events', check: assertEvents },
  { domain: 'market', check: assertMarket },
  { domain: 'futures positions', check: assertFuturesPositions },
  { domain: 'elevator settlements', check: assertElevatorSettlements },
  { domain: 'storage assignments', check: assertStorageAssignments },
  { domain: 'structures', check: assertStructures },
  { domain: 'structure references', check: assertStructureReferences },
  { domain: 'ledger', check: assertLedger },
  { domain: 'compliance', check: assertComplianceState },
  { domain: 'waste', check: assertWasteState },
  { domain: 'scheduled items', check: assertScheduledItems },
  { domain: 'yard diesel cap', check: assertYardDieselCap },
  { domain: 'aid filings', check: assertAidFilings },
  { domain: 'work orders', check: assertWorkOrders },
  { domain: 'soils', check: assertSoils },
  { domain: 'field chemical', check: assertFieldChemicalState },
  { domain: 'crop stands', check: assertCropStands },
  { domain: 'seed state', check: assertSeedState },
  { domain: 'community', check: assertCommunity },
  { domain: 'community equipment loans', check: assertCommunityEquipmentLoans },
  { domain: 'food bank intake', check: assertFoodBankIntake },
  { domain: 'reputation', check: assertReputation },
  {
    domain: 'neighbour standing mirror',
    check: assertNeighbourStandingMirror,
  },
  {
    domain: 'standing reload round trip',
    check: assertStandingReloadRoundTrip,
  },
  { domain: 'subscriptions', check: assertSubscriptions },
  { domain: 'forage', check: assertForageState },
  { domain: 'consultation', check: assertConsultationState },
  { domain: 'advice', check: assertAdviceState },
  { domain: 'manure storage', check: assertManureStorageState },
  {
    domain: 'manure storage mass conservation',
    check: assertManureStorageMassConservation,
  },
  { domain: 'water ops', check: assertWaterOpsState },
  { domain: 'shop', check: assertShopState },
  { domain: 'market rhythm', check: assertMarketRhythmState },
  { domain: 'greenhouse', check: assertGreenhouseState },
  { domain: 'harvest logistics', check: assertHarvestLogisticsState },
  { domain: 'herd work', check: assertHerdWorkState },
  { domain: 'care ledgers', check: assertCareLedgers },
  { domain: 'certifications', check: assertCertifications },
  {
    domain: 'sensing marketing water',
    check: assertSensingMarketingWaterState,
  },
  { domain: 'foundation seams', check: assertFoundationSeams },
  { domain: 'advanced systems', check: assertAdvancedSystemsState },
  { domain: 'grid quality', check: assertGridQualityState },
  { domain: 'extended sub seams', check: assertExtendedSubSeams },
  { domain: 'infrastructure', check: assertInfrastructureState },
  { domain: 'bin entry', check: assertBinEntryState },
  { domain: 'drying batch', check: assertDryingBatchState },
  { domain: 'dryer asset', check: assertDryerAssetState },
  { domain: 'harvest log', check: assertHarvestLogState },
  { domain: 'upkeep ledger', check: assertUpkeepLedgerState },
  { domain: 'coop', check: assertCoopState },
  {
    domain: 'work order coverage',
    check: (state) => {
      for (const order of state.workOrders) {
        if (order.coverage === undefined) continue;
        try {
          assertCoverageInvariants(order);
        } catch (error) {
          throw new TypeError(
            `work order ${order.id} coverage is invalid: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }
    },
  },
];

export interface StateInvariantVerdict {
  readonly domain: string;
  readonly ok: boolean;
  readonly error?: string;
}

/** Mutable run-scoped hub evidence; filled only inside a scoped attempt. */
export interface InvariantCheckEvidence {
  checks: number;
  failures: number;
}

const INVARIANT_EVIDENCE_STORAGE =
  new AsyncLocalStorage<InvariantCheckEvidence>();

/** Runs a callback with an invariant-check evidence sink scoped to its async context. */
export function withInvariantEvidence<T>(
  evidence: InvariantCheckEvidence,
  fn: () => T,
): T {
  return INVARIANT_EVIDENCE_STORAGE.run(evidence, fn);
}

function recordInvariantCheck(failed: boolean): void {
  const sink = INVARIANT_EVIDENCE_STORAGE.getStore();
  if (sink === undefined) return;
  sink.checks += 1;
  if (failed) sink.failures += 1;
}

export function assertStateInvariants(
  state: FarmState,
  context?: StateInvariantContext,
): void {
  for (const entry of STATE_INVARIANT_DOMAINS) {
    try {
      entry.check(state, context);
    } catch (error) {
      recordInvariantCheck(true);
      // Attach the failing domain so a single fail-fast message attributes to
      // exactly one subsystem; the raw per-domain message stays intact.
      const message = error instanceof Error ? error.message : String(error);
      const tagged = `[${entry.domain}] ${message}`;
      if (error instanceof RangeError) {
        throw new RangeError(tagged);
      }
      throw new TypeError(tagged);
    }
  }
  recordInvariantCheck(false);
}

/**
 * Per-domain invariant verdicts: each domain check runs in isolation so a
 * single failure reports which boundary failed without hiding the rest.
 */
export function stateInvariantVerdicts(
  state: FarmState,
  context?: StateInvariantContext,
): readonly StateInvariantVerdict[] {
  return STATE_INVARIANT_DOMAINS.map((entry) => {
    try {
      entry.check(state, context);
      return { domain: entry.domain, ok: true };
    } catch (error) {
      return {
        domain: entry.domain,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
}

/** Low-cost invariant tier run after every tick, in every phase. */
export function assertSummaryInvariants(state: FarmState): void {
  if (state.schemaVersion !== 1) {
    throw new TypeError('state schemaVersion must be 1');
  }
  // Re-check the journal-to-account projection on every tick so a direct write
  // to a ledger account row that bypasses postLedgerEntry is caught on the
  // phase boundary instead of waiting for the Night-close hub.
  assertLedgerBalanced(state.ledger);
  if (accountBalanceCents(state.ledger, 'cash') !== state.finance.cashCents) {
    throw new TypeError('ledger cash must equal the finance cash balance');
  }
  if (!Number.isSafeInteger(state.finance.cashCents)) {
    throw new TypeError('finance.cashCents must be a safe integer');
  }
  const counters = [
    { label: 'clock.yearIndex', value: state.clock.yearIndex },
    { label: 'clock.ticks', value: state.clock.ticks },
    { label: 'finance.debtCents', value: state.finance.debtCents },
    {
      label: 'finance.operatingLineCents',
      value: state.finance.operatingLineCents,
    },
  ];
  const invalid = counters.filter(
    ({ value }) => !Number.isSafeInteger(value) || value < 0,
  );
  if (invalid.length > 0) {
    const details = invalid
      .map(({ label, value }) => `${label}=${value}`)
      .join(', ');
    throw new TypeError(
      `state contains a negative or unsafe quantity: ${details}`,
    );
  }
  // The closed work-order vocabulary is cheap to check and is the corruption
  // class a day-phase tick can introduce; catch it here instead of waiting for
  // the night-close hub scan.
  for (const order of state.workOrders) {
    if (!WORK_ORDER_STATUSES.includes(order.status)) {
      throw new TypeError(`work order ${order.id} has an invalid status`);
    }
    if (!WORK_ORDER_OPERATIONS.includes(order.operation)) {
      throw new TypeError(`work order ${order.id} has an invalid operation`);
    }
    if (
      !Number.isFinite(order.progressPct) ||
      order.progressPct < 0 ||
      order.progressPct > 100
    ) {
      throw new TypeError(`work order ${order.id} progress must be 0..100`);
    }
  }
  // Duplicate ids are the corruption class a day-phase mutation can introduce
  // without breaking any scalar balance, so check them on the every-tick tier
  // instead of deferring to the Night-close hub.
  assertUniqueIds(state);
}

/**
 * Keeps the co-op seam reconciled with the ledger and the year guards.
 * Purpose: catch a double patronage credit or an orphaned equity asset before
 * it reaches NAV. Owner: state invariants hub. Sync: `coop.equityCents` must
 * equal the `coop_equity` asset balance, delivered volume must cover the
 * patronized volume, and a year can settle patronage at most once.
 */
function assertCoopState(state: FarmState): void {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined) return;
  if (!Number.isSafeInteger(coop.equityCents) || coop.equityCents < 0) {
    throw new TypeError('coop equity must be a non-negative safe integer');
  }
  const ledgerEquity = accountBalanceCents(state.ledger, 'coop_equity');
  if (ledgerEquity !== coop.equityCents) {
    throw new TypeError(
      `coop equity ${coop.equityCents}c disagrees with coop_equity ledger ${ledgerEquity}c`,
    );
  }
  const delivered = coop.deliveredBushels ?? 0;
  const patronized = coop.patronizedBushels ?? 0;
  if (
    !Number.isFinite(delivered) ||
    !Number.isFinite(patronized) ||
    delivered < 0 ||
    patronized < 0 ||
    patronized > delivered + 1e-6
  ) {
    throw new TypeError(
      'coop patronized bushels must not exceed delivered bushels',
    );
  }
  const year = coop.lastPatronageYearIndex;
  if (year !== undefined) {
    if (
      !Number.isSafeInteger(year) ||
      year < 0 ||
      year > state.clock.yearIndex
    ) {
      throw new TypeError('coop lastPatronageYearIndex must be a valid year');
    }
    const settlements = state.notices.filter(
      (notice) => notice.code === 'COOP_PATRONAGE' && notice.yearIndex === year,
    );
    if (settlements.length > 1) {
      throw new TypeError('coop patronage settled more than once in a year');
    }
  }
  const applications = state.programsState?.applications ?? [];
  const funds = state.programsState?.funds ?? {};
  const debtKey = coopCallDebtKey();
  for (const [key, value] of Object.entries(funds)) {
    if (
      (key === debtKey || key.startsWith(`${debtKey}:`)) &&
      (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
    ) {
      throw new TypeError('coop call default debt must be non-negative');
    }
  }
  const payableIds = new Set<string>();
  for (const entry of applications) {
    if (entry.startsWith(COOP_CALL_DEFAULT_PREFIX)) {
      const rest = entry.slice(COOP_CALL_DEFAULT_PREFIX.length);
      const separator = rest.indexOf(':');
      const markerYear = Number(
        separator < 0 ? rest : rest.slice(0, separator),
      );
      if (
        !Number.isSafeInteger(markerYear) ||
        markerYear < 0 ||
        markerYear > state.clock.yearIndex
      ) {
        throw new TypeError('coop call default marker has an invalid year');
      }
      continue;
    }
    if (!entry.startsWith(COOP_CALL_PAYABLE_PREFIX)) continue;
    const id = entry.slice(COOP_CALL_PAYABLE_PREFIX.length);
    if (id.length === 0 || payableIds.has(id)) {
      throw new TypeError('coop call payable marker is invalid or duplicated');
    }
    payableIds.add(id);
    const cents = funds[`${COOP_CALL_PAYABLE_CENTS_PREFIX}${id}`];
    if (typeof cents !== 'number' || !Number.isFinite(cents) || cents < 0) {
      throw new TypeError(`coop call payable ${id} has no recorded balance`);
    }
  }
  for (const key of Object.keys(funds)) {
    if (!key.startsWith(COOP_CALL_PAYABLE_CENTS_PREFIX)) continue;
    const id = key.slice(COOP_CALL_PAYABLE_CENTS_PREFIX.length);
    if (!payableIds.has(id)) {
      throw new TypeError(`coop call payable balance ${id} has no marker`);
    }
  }
}

/** Checks that agent memory stays inside its published structural bounds. */
function assertMemoryState(memory: MemoryState | undefined): void {
  if (memory === undefined) return;
  for (const value of Object.values(memory.sections ?? {})) {
    if (
      typeof value !== 'string' ||
      value.length > MEMORY_SECTION_CHARACTER_LIMIT
    ) {
      throw new TypeError('memory section value is invalid');
    }
  }
  for (const entries of Object.values(memory.entries ?? {})) {
    if (Object.keys(entries).length > MEMORY_SECTION_ENTRY_LIMIT) {
      throw new TypeError('memory section entry count is invalid');
    }
    for (const entry of Object.values(entries)) {
      let characters = 0;
      let shapeValid = typeof entry === 'object' && entry !== null;
      if (shapeValid) {
        for (const field of Object.values(entry)) {
          if (typeof field === 'string' || typeof field === 'number') {
            characters += String(field).length;
          } else if (
            Array.isArray(field) &&
            field.every((item) => typeof item === 'string')
          ) {
            for (const item of field) characters += item.length;
          } else {
            shapeValid = false;
          }
        }
      }
      if (!shapeValid || characters > MEMORY_ENTRY_CHARACTER_LIMIT) {
        throw new TypeError('memory entry is invalid');
      }
    }
  }
  if (
    typeof memory.scratchpad !== 'string' ||
    memory.scratchpad.length > MEMORY_SCRATCHPAD_CHARACTER_LIMIT
  ) {
    throw new TypeError('memory scratchpad is invalid');
  }
  const archive = memory.archive;
  if (archive !== undefined) {
    if (
      !Array.isArray(archive) ||
      archive.length > MEMORY_ARCHIVE_ENTRY_LIMIT
    ) {
      throw new TypeError('memory archive is invalid');
    }
    for (const entry of archive) {
      const value = entry.value;
      if (
        !isMemorySection(entry.section) ||
        (entry.entryId !== undefined && entry.entryId.length === 0) ||
        (typeof value !== 'string' &&
          (typeof value !== 'object' ||
            value === null ||
            Array.isArray(value))) ||
        !Number.isSafeInteger(entry.archivedAt?.yearIndex) ||
        entry.archivedAt.yearIndex < 0 ||
        !Number.isSafeInteger(entry.archivedAt?.day) ||
        entry.archivedAt.day < 1 ||
        entry.archivedAt.day > 365 ||
        (entry.reason !== 'overwritten' && entry.reason !== 'deleted')
      ) {
        throw new TypeError('memory archive entry is invalid');
      }
    }
  }
  if (
    memory.archiveOverflowCount !== undefined &&
    (!Number.isSafeInteger(memory.archiveOverflowCount) ||
      memory.archiveOverflowCount < 0)
  ) {
    throw new TypeError('memory archive overflow count is invalid');
  }
}

/**
 * Validates persisted residue outcomes and bounded lot holds. Purpose: keep a
 * forged or malformed result out of persisted state that the sale gate treats
 * as authoritative. Owner: food-safety seam; Sync: accepts only the closed
 * `ResidueTestResult` reason vocabulary and non-negative integer holds.
 */
function assertFoodSafetyState(state: FarmState): void {
  const reasons: ReadonlySet<string> = new Set([
    'OK',
    'RESIDUE',
    'FOREIGN_MATTER',
  ]);
  for (const lot of state.inventory ?? []) {
    const hold = (lot as { lotHoldUntilTick?: unknown }).lotHoldUntilTick;
    if (
      hold !== undefined &&
      (!Number.isSafeInteger(hold) || (hold as number) < 0)
    ) {
      throw new TypeError(
        `lot ${lot.id} lotHoldUntilTick must be a non-negative safe integer`,
      );
    }
    const result = (lot as { residueTestResult?: unknown }).residueTestResult;
    if (result === undefined) continue;
    if (
      typeof result !== 'object' ||
      result === null ||
      Array.isArray(result)
    ) {
      throw new TypeError(`lot ${lot.id} residueTestResult must be an object`);
    }
    const row = result as Record<string, unknown>;
    const tested = row['tested'];
    const passed = row['passed'];
    const reason = row['reason'];
    const riskPct = row['riskPct'];
    const fineCents = row['fineCents'];
    if (typeof tested !== 'boolean' || typeof passed !== 'boolean') {
      throw new TypeError(
        `lot ${lot.id} residueTestResult tested/passed must be booleans`,
      );
    }
    if (typeof reason !== 'string' || !reasons.has(reason)) {
      throw new TypeError(`lot ${lot.id} residueTestResult reason is invalid`);
    }
    if (
      typeof riskPct !== 'number' ||
      !Number.isFinite(riskPct) ||
      riskPct < 0 ||
      riskPct > 100
    ) {
      throw new TypeError(`lot ${lot.id} residueTestResult riskPct is invalid`);
    }
    if (!Number.isSafeInteger(fineCents) || (fineCents as number) < 0) {
      throw new TypeError(
        `lot ${lot.id} residueTestResult fineCents must be a non-negative safe integer`,
      );
    }
    const retests = (lot as { residueTestRetests?: unknown })
      .residueTestRetests;
    if (
      retests !== undefined &&
      (!Number.isSafeInteger(retests) || (retests as number) < 0)
    ) {
      throw new TypeError(
        `lot ${lot.id} residueTestRetests must be a non-negative safe integer`,
      );
    }
  }
}

/** Assert compliance state. */
function assertComplianceState(state: FarmState): void {
  const compliance = state.extendedSystems?.compliance;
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
        filing.thresholdEnforcement !== 'unconfigured' &&
        filing.thresholdEnforcement !== 'enforced') ||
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
    // Zone soil is the per-zone water authority for VRI settlement: no zone
    // may hold more water than its own field capacity.
    for (const [zoneId, zoneSoil] of Object.entries(field.zoneSoils ?? {})) {
      if (
        !Number.isFinite(zoneSoil.waterMm) ||
        zoneSoil.waterMm < 0 ||
        zoneSoil.waterMm > zoneSoil.fieldCapacityMm + 1e-9
      ) {
        throw new TypeError(
          `field ${field.id} zone ${zoneId} soil water is out of bounds`,
        );
      }
    }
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

/**
 * Bounded, non-negative chemical pressure on every field.
 */
export function assertFieldChemicalState(state: FarmState): void {
  const bands = [
    ['weedSeedbank', 'weed seedbank'],
    ['herbicideCarryover', 'herbicide carryover'],
  ] as const;
  for (const field of state.fields) {
    for (const [key, label] of bands) {
      const value = field[key];
      if (value === undefined) continue;
      if (!Number.isFinite(value) || value < 0 || value > 1) {
        throw new TypeError(`${label} on ${field.id} is out of bounds`);
      }
    }
    const resistance = fieldMoaResistance(state.workOrders, field.id);
    if (!Number.isFinite(resistance) || resistance < 0 || resistance > 1) {
      throw new TypeError(`spray resistance on ${field.id} is out of bounds`);
    }
    // The persisted weed-resistance stamp is part of the same chemical sweep:
    // a forged factor would silently change later spray decisions.
    const stamp = field.weedResistance;
    if (
      stamp !== undefined &&
      (!Number.isFinite(stamp.factor) ||
        stamp.factor < 0 ||
        stamp.factor > 1 ||
        (stamp.mode !== 'weeder' && stamp.mode !== 'hoe') ||
        !Number.isSafeInteger(stamp.sameModeStreak) ||
        stamp.sameModeStreak < 0 ||
        stamp.orderId.length === 0 ||
        !Number.isSafeInteger(stamp.yearIndex) ||
        stamp.yearIndex < 0 ||
        !Number.isSafeInteger(stamp.day) ||
        stamp.day < 1 ||
        stamp.day > 365)
    ) {
      throw new TypeError(
        `weed resistance stamp on ${field.id} is out of bounds`,
      );
    }
    // REI closure: an open re-entry window must be a real tick stamp, and its
    // day/year mirror must stay inside the clock range.
    if (field.rei !== undefined) {
      const rei = field.rei;
      if (
        (rei.untilTick !== undefined &&
          (!Number.isSafeInteger(rei.untilTick) || rei.untilTick < 0)) ||
        (rei.untilDay !== undefined &&
          (!Number.isSafeInteger(rei.untilDay) ||
            rei.untilDay < 1 ||
            rei.untilDay > 365)) ||
        (rei.untilYearIndex !== undefined &&
          (!Number.isSafeInteger(rei.untilYearIndex) || rei.untilYearIndex < 0))
      ) {
        throw new TypeError(`REI clock on ${field.id} is out of bounds`);
      }
    }
    // Plant-back stamp: the applied day/year and required interval are one
    // coherent record, bounded to the crop-year and a sane interval.
    if (
      field.plantBackRequiredDays !== undefined &&
      (!Number.isFinite(field.plantBackRequiredDays) ||
        field.plantBackRequiredDays < 0 ||
        field.plantBackRequiredDays > 365)
    ) {
      throw new TypeError(
        `plant-back required days on ${field.id} is out of bounds`,
      );
    }
    if (field.plantBackAppliedDay !== undefined) {
      if (
        !Number.isSafeInteger(field.plantBackAppliedDay) ||
        field.plantBackAppliedDay < 1 ||
        field.plantBackAppliedDay > 365 ||
        field.plantBackAppliedYear === undefined ||
        !Number.isSafeInteger(field.plantBackAppliedYear) ||
        field.plantBackAppliedYear < 0
      ) {
        throw new TypeError(`plant-back stamp on ${field.id} is out of bounds`);
      }
    }
    if (field.sprayRateByProduct !== undefined) {
      for (const [productId, rate] of Object.entries(
        field.sprayRateByProduct,
      )) {
        if (productId.length === 0 || !Number.isFinite(rate) || rate < 0) {
          throw new TypeError(
            `spray rate for ${productId || 'unknown'} on ${field.id} is out of bounds`,
          );
        }
      }
      if (
        field.sprayRateYearIndex !== undefined &&
        (!Number.isSafeInteger(field.sprayRateYearIndex) ||
          field.sprayRateYearIndex < 0)
      ) {
        throw new TypeError(
          `spray rate crop year on ${field.id} is out of bounds`,
        );
      }
    }
    // Zone-level spray resistance is a live gate input
    // (`sprayThresholdBlock` reads `zoneSpray[zoneId].resistanceByMoa`), so a
    // forged value would silently clear or trip the zone gate.
    if (field.zoneSpray !== undefined) {
      for (const [zoneId, zone] of Object.entries(field.zoneSpray)) {
        if (zoneId.length === 0) {
          throw new TypeError(
            `zone spray entry on ${field.id} has an empty zone id`,
          );
        }
        for (const [mode, value] of Object.entries(
          zone.resistanceByMoa ?? {},
        )) {
          if (
            mode.length === 0 ||
            !Number.isFinite(value) ||
            value < 0 ||
            value > 1
          ) {
            throw new TypeError(
              `zone spray resistance for ${mode || 'unknown'} in ${zoneId} on ${field.id} is out of bounds`,
            );
          }
        }
        for (const [mode, streak] of Object.entries(
          zone.resistanceStreakByMoa ?? {},
        )) {
          if (
            mode.length === 0 ||
            !Number.isSafeInteger(streak) ||
            streak < 0
          ) {
            throw new TypeError(
              `zone spray resistance streak for ${mode || 'unknown'} in ${zoneId} on ${field.id} is out of bounds`,
            );
          }
        }
      }
    }
  }
}

/**
 * T4 bin-prep record guard: optional, bounded, JSON-safe and presence-agnostic.
 * Absent fields price as unprepped; a present year/day pair must both be
 * present and bounded, and the bait flag must be a plain boolean.
 */
function assertBinPrepRecord(structure: FarmState['structures'][number]): void {
  const hasYear = structure.lastBinPrepYearIndex !== undefined;
  const hasDay = structure.lastBinPrepDay !== undefined;
  if (hasYear !== hasDay) {
    throw new TypeError(
      `storage ${structure.id} has an incomplete bin-prep clock`,
    );
  }
  if (
    hasYear &&
    (!Number.isSafeInteger(structure.lastBinPrepYearIndex) ||
      (structure.lastBinPrepYearIndex as number) < 0 ||
      !Number.isSafeInteger(structure.lastBinPrepDay) ||
      (structure.lastBinPrepDay as number) < 1 ||
      (structure.lastBinPrepDay as number) > 365)
  ) {
    throw new TypeError(`storage ${structure.id} has an invalid bin-prep date`);
  }
  if (
    structure.binBaited !== undefined &&
    typeof structure.binBaited !== 'boolean'
  ) {
    throw new TypeError(`storage ${structure.id} has an invalid bait flag`);
  }
}

export const ELEVATOR_RECEIVING_STRUCTURE_ID = 'elevator';

/**
 * Guards the persisted elevator settlement seam against replay and duplicate
 * cash postings. Purpose: a settlement ticket id must identify exactly one
 * payment, so a repeated or fabricated id can never credit cash twice.
 * Owner: state invariants. Sync: ids and net cents come from the deterministic
 * key built by the settlement tool from lot id, day, year and haul order.
 */
function assertElevatorSettlements(state: FarmState): void {
  const records = state.elevator?.settlements;
  if (records === undefined) return;
  const seen = new Set<string>();
  for (const record of records) {
    if (
      typeof record.ticketId !== 'string' ||
      record.ticketId.length === 0 ||
      typeof record.lotId !== 'string' ||
      record.lotId.length === 0 ||
      !Number.isSafeInteger(record.yearIndex) ||
      record.yearIndex < 0 ||
      !Number.isSafeInteger(record.day) ||
      record.day < 1 ||
      record.day > 365 ||
      !Number.isSafeInteger(record.netCents) ||
      record.netCents < 0
    ) {
      throw new TypeError('persisted elevator settlement record is invalid');
    }
    if (seen.has(record.ticketId)) {
      throw new TypeError(
        `duplicate elevator settlement ticket id ${record.ticketId}`,
      );
    }
    seen.add(record.ticketId);
  }
}

/**
 * Rejects machine lay-up references to structures that no longer exist.
 * Purpose: a shed sale must never leave a laid-up machine pointing at a sold
 * structure. Owner: state invariants. Sync: only `layUpStructureId` is a
 * structure seam; `herd.housingId` names a `state.housings` entry and is
 * intentionally left to the housing invariants.
 */
function assertStructureReferences(state: FarmState): void {
  const structureIds = new Set(state.structures.map((item) => item.id));
  for (const machine of state.machinery.machines) {
    const shedId = machine.layUpStructureId;
    if (shedId !== undefined && !structureIds.has(shedId)) {
      throw new TypeError(
        `machine ${machine.machineId} references unknown structure ${shedId}`,
      );
    }
  }
  // A pen owes its head capacity to the structure whose floor area granted it:
  // an occupied pen must not point at a sold structure. An empty pen may keep a
  // stale link; `move_herd` refuses newcomers when the structure is gone.
  const housings = state.housings ?? [];
  if (housings.length === 0) return;
  const occupancy = housingOccupancy(housings, state.livestock);
  for (const housing of housings) {
    const structureId = housing.structureId;
    if (structureId === undefined) continue;
    if (
      !structureIds.has(structureId) &&
      (occupancy.get(housing.id) ?? 0) > 0
    ) {
      throw new TypeError(
        `housing ${housing.id} is occupied but references unknown structure ${structureId}`,
      );
    }
  }
}

/**
 * Validates structure identity and the setpoint/capacity fields every storage
 * read assumes. A forged save must not carry a negative capacity, a condition
 * outside 0..100 or an unphysical holding setpoint past the hub.
 */
function assertStructures(state: FarmState): void {
  const ids = new Set<string>();
  for (const structure of state.structures) {
    if (
      structure.id.length === 0 ||
      ids.has(structure.id) ||
      structure.name.length === 0 ||
      structure.capacityUnit.length === 0 ||
      !Number.isFinite(structure.capacity) ||
      structure.capacity < 0 ||
      !Number.isFinite(structure.condition) ||
      structure.condition < 0 ||
      structure.condition > 100 ||
      !Number.isFinite(structure.resaleValueCents) ||
      structure.resaleValueCents < 0 ||
      (structure.bunchCapacity !== undefined &&
        (!Number.isFinite(structure.bunchCapacity) ||
          structure.bunchCapacity < 0)) ||
      (structure.holdingTempC !== undefined &&
        (!Number.isFinite(structure.holdingTempC) ||
          structure.holdingTempC < -40 ||
          structure.holdingTempC > 60)) ||
      (structure.holdingRhPct !== undefined &&
        (!Number.isFinite(structure.holdingRhPct) ||
          structure.holdingRhPct < 0 ||
          structure.holdingRhPct > 100))
    ) {
      throw new TypeError(`structure ${structure.id} is invalid`);
    }
    ids.add(structure.id);
  }
}

/** Ensures stored lots are assigned to compatible available structures. */
function assertStorageAssignments(
  state: FarmState,
  context?: StateInvariantContext,
): void {
  for (const structure of state.structures) {
    assertBinPrepRecord(structure);
  }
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
    // A storage-sensitive lot may carry its clock from harvest before it is
    // assigned a bin; the clock is valid for an unstored bushel lot too.
    if (
      hasWetHoldingHours &&
      (typeof lot.wetHoldingHours !== 'number' ||
        !Number.isFinite(lot.wetHoldingHours) ||
        lot.wetHoldingHours < 0 ||
        typeof lot.wetHoldingLimitHours !== 'number' ||
        !Number.isFinite(lot.wetHoldingLimitHours) ||
        lot.wetHoldingLimitHours <= 0 ||
        (lot.unit !== 'bu' && !isGrainWeightLot(lot)))
    ) {
      throw new TypeError(
        `inventory lot ${lot.id} has an invalid wet-holding clock`,
      );
    }
    // A dry lot must not keep the wet clock: drying/aeration clear it, so a
    // clock plus safe moisture means a stale timer would keep pricing wet-bin
    // loss on grain that is already dry.
    if (hasWetHoldingHours && typeof lot.moisturePct === 'number') {
      // Resolve against the run's pinned bundle when supplied; the static JSON
      // import is the fallback for catalog-less validation calls.
      const profile = (
        context?.grainHandling?.profiles ?? grainHandlingCatalog.profiles
      ).find(
        (candidate) =>
          candidate.crop_id === lot.productId &&
          (candidate.handling_class === 'grain' ||
            candidate.handling_class === 'oilseed'),
      );
      const safeMaxPct = profile?.safe_storage_moisture_pct?.max;
      if (
        safeMaxPct !== undefined &&
        safeMaxPct !== null &&
        lot.moisturePct <= safeMaxPct
      ) {
        throw new TypeError(
          `inventory lot ${lot.id} is dry but still carries a wet-holding clock`,
        );
      }
    }
    if (structureId === undefined) continue;
    if (structureId.trim().length === 0) {
      throw new TypeError(`inventory lot ${lot.id} has an invalid storage ID`);
    }
    if (structureId === ELEVATOR_RECEIVING_STRUCTURE_ID) continue;
    const structure = structures.get(structureId);
    if (structure === undefined) {
      throw new TypeError(
        `inventory lot ${lot.id} references missing storage ${structureId}`,
      );
    }
    if (structure.capacityUnit !== lot.unit) {
      // The oilseed weight bridge stores a pounds-denominated oilseed lot in a
      // bushel bin (`store_grain`/`move` convert on the test-weight basis), so
      // that pairing is compatible; every other unit mismatch is not.
      if (!(structure.capacityUnit === 'bu' && isGrainWeightLot(lot))) {
        throw new TypeError(
          `inventory lot ${lot.id} unit does not match storage ${structureId}`,
        );
      }
    }
    const occupiedLotQuantity =
      structure.capacityUnit === 'bu' && isGrainWeightLot(lot)
        ? lot.quantity / (grainWeightLbPerBushel(lot.productId) ?? 1)
        : lot.quantity;
    const occupied =
      (occupiedByStructure.get(structureId) ?? 0) + occupiedLotQuantity;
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
    if (!WORK_ORDER_OPERATIONS.includes(order.operation)) {
      throw new TypeError(`work order ${order.id} has an invalid operation`);
    }
    if (
      order.lastProgressHours !== undefined &&
      (!Number.isFinite(order.lastProgressHours) || order.lastProgressHours < 0)
    ) {
      throw new TypeError(`work order ${order.id} has invalid progress hours`);
    }
    if (
      !Number.isFinite(order.progressPct) ||
      order.progressPct < 0 ||
      order.progressPct > 100
    ) {
      throw new TypeError(`work order ${order.id} progress must be 0..100`);
    }
    if (!Number.isFinite(order.acres) || order.acres <= 0) {
      throw new TypeError(`work order ${order.id} acres must be positive`);
    }
    if (
      !state.fields.some((field) => field.id === order.fieldId) &&
      !(state.extendedSystems?.customJobMarket?.sites ?? []).some(
        (site) => site.siteId === order.fieldId,
      )
    ) {
      throw new TypeError(
        `work order ${order.id} references unknown field ${order.fieldId}`,
      );
    }
    if (
      order.machineId !== null &&
      order.machineId !== 'CONTRACTOR' &&
      !state.machinery.machines.some(
        (machine) => machine.machineId === order.machineId,
      )
    ) {
      throw new TypeError(
        `work order ${order.id} references unknown machine ${order.machineId}`,
      );
    }
    if (
      order.operatorId !== null &&
      order.operatorId !== 'W-owner' &&
      order.operatorId !== 'CONTRACTOR' &&
      !(state.labour?.workers ?? []).some(
        (worker) => worker.id === order.operatorId && worker.employed,
      )
    ) {
      throw new TypeError(
        `work order ${order.id} references unknown operator ${order.operatorId}`,
      );
    }
    if (
      (order.status === 'active' || order.status === 'reserved') &&
      (order.machineId === null || order.operatorId === null) &&
      order.operation !== 'herd_work'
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
      (order.operation === 'winterise_irrigation' &&
        order.effectData?.kind !== 'winterise_irrigation') ||
      (order.operation === 'verify_field' &&
        order.effectData?.kind !== 'verify_field') ||
      (order.effectData?.kind === 'plant_crop' &&
        order.operation !== 'plant') ||
      (order.effectData?.kind === 'harvest_crop' &&
        order.operation !== 'harvest') ||
      (order.effectData?.kind === 'fertilize_soil' &&
        order.operation !== 'fertilize') ||
      (order.effectData?.kind === 'lime_soil' &&
        order.operation !== 'fertilize') ||
      (order.effectData?.kind === 'winterise_irrigation' &&
        order.operation !== 'winterise_irrigation') ||
      (order.effectData?.kind === 'verify_field' &&
        order.operation !== 'verify_field')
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
        order.effectData.tonsPerAcre <= 0 ||
        (order.effectData.hopperLoads !== undefined &&
          (!Number.isSafeInteger(order.effectData.hopperLoads) ||
            order.effectData.hopperLoads < 1)))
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
      (stand.infectionPressure !== undefined &&
        (!Number.isFinite(stand.infectionPressure) ||
          stand.infectionPressure < 0 ||
          stand.infectionPressure > 1)) ||
      (stand.leafWetnessHours !== undefined &&
        (!Number.isFinite(stand.leafWetnessHours) ||
          stand.leafWetnessHours < 0 ||
          stand.leafWetnessHours > 24)) ||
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
    // A persisted cut ledger must be internally consistent and exist on every ornamental
    // stand, or a stale or caller-authored counter could mint a cut after the plan is exhausted.
    const flowerCutError = flowerCutLedgerError(`field ${field.id}`, stand);
    if (flowerCutError !== null) {
      throw new TypeError(flowerCutError);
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

/**
 * Reconciles the persisted seed-consumption seam and the flower stand
 * population baseline: consumed work-order ids must exist, their settlements
 * must match the plant order and carry non-negative quantities, and a flower
 * stand that publishes a target population must do so with a positive number.
 */
function assertSeedState(state: FarmState): void {
  const seam = state.extendedSystems?.inputMarketSeedConsumption;
  if (seam !== undefined) {
    const orderById = new Map(
      state.workOrders.map((order) => [order.id, order] as const),
    );
    const consumedIds = seam.workOrderIds ?? [];
    for (const workOrderId of consumedIds) {
      if (!orderById.has(workOrderId)) {
        throw new TypeError(
          `seed consumption references missing work order ${workOrderId}`,
        );
      }
    }
    for (const settlement of seam.settlements ?? []) {
      if (!consumedIds.includes(settlement.workOrderId)) {
        throw new TypeError(
          `seed settlement ${settlement.workOrderId} is not recorded on the consumption seam`,
        );
      }
      const order = orderById.get(settlement.workOrderId);
      if (order === undefined) {
        throw new TypeError(
          `seed settlement references missing work order ${settlement.workOrderId}`,
        );
      }
      if (!Number.isFinite(settlement.quantity) || settlement.quantity <= 0) {
        throw new TypeError(
          `seed settlement ${settlement.workOrderId} has an invalid quantity`,
        );
      }
      if (
        !Number.isFinite(settlement.valueCents) ||
        settlement.valueCents < 0
      ) {
        throw new TypeError(
          `seed settlement ${settlement.workOrderId} has an invalid value`,
        );
      }
      if (
        order.effectData?.kind === 'plant_crop' &&
        Number.isFinite(order.effectData.seedUnits) &&
        Math.abs(order.effectData.seedUnits - settlement.quantity) > 1e-9
      ) {
        throw new TypeError(
          `seed settlement ${settlement.workOrderId} disagrees with its plant work order seedUnits`,
        );
      }
      for (const fragment of settlement.lots) {
        if (!Number.isFinite(fragment.quantity) || fragment.quantity <= 0) {
          throw new TypeError(
            `seed settlement ${settlement.workOrderId} has an invalid lot quantity`,
          );
        }
        if (!Number.isFinite(fragment.valueCents) || fragment.valueCents < 0) {
          throw new TypeError(
            `seed settlement ${settlement.workOrderId} has an invalid lot value`,
          );
        }
      }
    }
  }
  const flowerCrops = new Set<string>(FLOWER_CROP_IDS);
  const checkStand = (
    label: string,
    stand:
      | {
          readonly cropId: string;
          readonly targetPlantsPerAcre?: number;
        }
      | undefined,
  ): void => {
    if (stand === undefined || !flowerCrops.has(stand.cropId)) return;
    if (stand.targetPlantsPerAcre === undefined) return;
    if (
      !Number.isFinite(stand.targetPlantsPerAcre) ||
      stand.targetPlantsPerAcre <= 0
    ) {
      throw new TypeError(
        `${label} has an invalid flower population target ${String(stand.targetPlantsPerAcre)}`,
      );
    }
  };
  for (const field of state.fields) {
    checkStand(`field ${field.id}`, field.cropStand);
    for (const zone of field.zones ?? []) {
      checkStand(`zone ${field.id}/${zone.id}`, zone.cropStand);
    }
  }
}

/** Checks that ledger records and account balances remain consistent. */
function assertLedger(state: FarmState): void {
  assertLedgerBalanced(state.ledger);
  if (accountBalanceCents(state.ledger, 'cash') !== state.finance.cashCents) {
    throw new TypeError('ledger cash must equal the finance cash balance');
  }
  const postingIds = new Set<string>();
  let highestSequence = 0;
  for (const posting of state.ledger.postings) {
    if (postingIds.has(posting.id)) {
      throw new TypeError('ledger posting IDs must be unique');
    }
    postingIds.add(posting.id);
    const match = /^POST-(\d{6,})$/.exec(posting.id);
    if (match !== null) {
      const sequence = Number(match[1]);
      if (Number.isSafeInteger(sequence) && sequence > highestSequence) {
        highestSequence = sequence;
      }
    }
  }
  if (
    state.ledger.nextPostingSequence !== undefined &&
    (!Number.isSafeInteger(state.ledger.nextPostingSequence) ||
      state.ledger.nextPostingSequence <= highestSequence)
  ) {
    throw new TypeError(
      'ledger next posting sequence must advance beyond its journal',
    );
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
  // NAV reads `finance.debtCents` directly, so it must equal the operating-line
  // ledger: principal plus accrued interest. Skipped while both liability
  // accounts are empty so a synthetic opening state with no borrowings yet
  // stays valid; once the line has postings, any drift is a hard error.
  const lineLedgerCents =
    accountBalanceCents(state.ledger, 'operating_loan') +
    accountBalanceCents(state.ledger, 'accrued_interest');
  if (lineLedgerCents !== 0 && state.finance.debtCents !== lineLedgerCents) {
    throw new TypeError(
      'finance debt must equal the operating-line ledger plus accrued interest',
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
  const reconstructed = clockAtTick(clock.ticks);
  if (
    reconstructed.yearIndex !== clock.yearIndex ||
    reconstructed.day !== clock.day ||
    reconstructed.phase !== clock.phase
  ) {
    throw new TypeError('state clock tick/day/phase dimensions disagree');
  }
}

/** One identity collection the uniqueness sweep covers. */
interface UniqueIdCollection {
  readonly name: string;
  readonly ids: (state: FarmState) => readonly string[];
}

const UNIQUE_ID_COLLECTIONS: readonly UniqueIdCollection[] = [
  { name: 'parcel', ids: (state) => state.land.parcels.map((p) => p.parcelId) },
  {
    name: 'machine',
    ids: (state) => state.machinery.machines.map((m) => m.machineId),
  },
  {
    name: 'term loan',
    ids: (state) => (state.finance.termLoans ?? []).map((l) => l.id),
  },
  { name: 'structure', ids: (state) => state.structures.map((s) => s.id) },
  { name: 'inventory lot', ids: (state) => state.inventory.map((l) => l.id) },
  { name: 'herd', ids: (state) => state.livestock.map((h) => h.id) },
  {
    name: 'apiary colony',
    ids: (state) => state.apiary.map((a) => a.colony.id),
  },
  { name: 'event', ids: (state) => state.events.map((e) => e.id) },
  { name: 'obligation', ids: (state) => state.obligations.map((o) => o.id) },
  { name: 'notice', ids: (state) => state.notices.map((n) => n.id) },
  { name: 'scheduled item', ids: (state) => state.scheduled.map((s) => s.id) },
  { name: 'work order', ids: (state) => state.workOrders.map((o) => o.id) },
  { name: 'field', ids: (state) => state.fields.map((f) => f.id) },
  {
    name: 'lease',
    ids: (state) => (state.leases?.agreements ?? []).map((l) => l.leaseId),
  },
  {
    name: 'leased parcel',
    ids: (state) =>
      (state.leases?.agreements ?? [])
        .filter((lease) => !lease.terminated && lease.parcelId !== undefined)
        .map((lease) => lease.parcelId as string),
  },
  {
    name: 'leased field',
    ids: (state) =>
      (state.leases?.agreements ?? [])
        .filter(
          (lease) => !lease.terminated && lease.pastureFieldId !== undefined,
        )
        .map((lease) => lease.pastureFieldId as string),
  },
  // Hired hands share the operator-id namespace with the owner node, so a
  // duplicate worker id must fail the canonical uniqueness sweep too.
  {
    name: 'labour worker',
    ids: (state) => (state.labour?.workers ?? []).map((w) => w.id),
  },
  {
    name: 'bound machine',
    ids: (state) => boundMachineIds(state.workOrders),
  },
  {
    name: 'bound attachment',
    ids: (state) => boundAttachmentIds(state.workOrders),
  },
  {
    name: 'bound operator',
    ids: (state) => boundOperatorIds(state.workOrders),
  },
  {
    name: 'automation asset',
    ids: (state) =>
      (state.extendedSystems?.automationAssets?.assets ?? []).map(
        (asset) => asset.id,
      ),
  },
  {
    name: 'infrastructure asset',
    ids: (state) =>
      (state.extendedSystems?.infrastructure?.assets ?? []).map(
        (asset) => asset.id,
      ),
  },
];

/** Rejects duplicate identifiers in state collections. */
function assertUniqueIds(state: FarmState): void {
  const failures: {
    readonly label: string;
    readonly duplicates: readonly string[];
  }[] = [];
  for (const collection of UNIQUE_ID_COLLECTIONS) {
    const ids = collection.ids(state);
    if (new Set(ids).size === ids.length) continue;
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) duplicates.add(id);
      seen.add(id);
    }
    failures.push({
      label: collection.name,
      duplicates: [...duplicates].sort(),
    });
  }
  const crossCollisions = crossCollectionIdCollisions(state);
  if (failures.length === 1 && crossCollisions.length === 0) {
    throw new TypeError(`state contains duplicate ${failures[0]?.label} IDs`);
  }
  if (failures.length > 0 || crossCollisions.length > 0) {
    const parts = [
      ...failures.map(
        (failure) => `${failure.label} (${failure.duplicates.join(', ')})`,
      ),
      ...crossCollisions.map((collision) => `cross-collection ${collision}`),
    ];
    throw new TypeError(`state contains duplicate IDs: ${parts.join('; ')}`);
  }
  if (
    state.workOrderIdSequence !== undefined &&
    (!Number.isSafeInteger(state.workOrderIdSequence) ||
      state.workOrderIdSequence < highestWorkOrderSequence(state.workOrders))
  ) {
    throw new TypeError('work-order ID sequence is invalid or behind live IDs');
  }
  const machineHighWater = state.extendedSystems?.machineIdHighWater;
  if (machineHighWater !== undefined) {
    const highestMachineId = state.machinery.machines.reduce(
      (highest, machine) => {
        const match = /^M-(\d+)$/.exec(machine.machineId);
        const sequence = match?.[1] === undefined ? 0 : Number(match[1]);
        return Number.isSafeInteger(sequence)
          ? Math.max(highest, sequence)
          : highest;
      },
      0,
    );
    if (
      !Number.isSafeInteger(machineHighWater) ||
      machineHighWater < highestMachineId
    ) {
      throw new TypeError('machine id high-water mark is behind live ids');
    }
  }
}

/** Entity id namespaces that must stay disjoint across collections. */
const CROSS_COLLECTION_ENTITY_NAMES = new Set([
  'parcel',
  'machine',
  'term loan',
  'structure',
  'inventory lot',
  'herd',
  'apiary colony',
  'event',
  'obligation',
  'notice',
  'scheduled item',
  'work order',
  'field',
  'lease',
  'labour worker',
]);

/**
 * Pairs whose ids coincide by design: a lease agreement is keyed by parcel,
 * and a Night deadline notice mirrors its own id onto the deadline wall.
 */
const ALLOWED_CROSS_COLLECTION_PAIRS = new Set([
  'lease|parcel',
  'notice|scheduled item',
]);

/**
 * Values shared between two entity id collections that are meant to be
 * disjoint. Derived reference collections (bound machine, leased parcel, ...)
 * intentionally repeat their target's id and are not compared.
 */
export function crossCollectionIdCollisions(
  state: FarmState,
): readonly string[] {
  const idOwners = new Map<string, string[]>();
  for (const collection of UNIQUE_ID_COLLECTIONS) {
    if (!CROSS_COLLECTION_ENTITY_NAMES.has(collection.name)) continue;
    for (const id of collection.ids(state)) {
      const owners = idOwners.get(id);
      if (owners === undefined) idOwners.set(id, [collection.name]);
      else if (!owners.includes(collection.name)) owners.push(collection.name);
    }
  }
  const collisions: string[] = [];
  for (const [id, owners] of idOwners) {
    if (owners.length < 2) continue;
    const pair = [...owners].sort().join('|');
    if (owners.length === 2 && ALLOWED_CROSS_COLLECTION_PAIRS.has(pair))
      continue;
    collisions.push(`${id} (${[...owners].sort().join(', ')})`);
  }
  return collisions.sort();
}

/** One per-collection uniqueness check row, published for the Integrity desk. */
export interface UniquenessCheckRow {
  readonly collection: string;
  readonly count: number;
  readonly unique: boolean;
  readonly duplicates?: readonly string[];
}

/**
 * Per-collection uniqueness coverage: names every identity collection the
 * invariant sweep checks and whether its ids are distinct. Publishes the
 * coverage count (n of N collections), never a bare pass.
 */
export function stateUniquenessChecks(
  state: FarmState,
): readonly UniquenessCheckRow[] {
  return UNIQUE_ID_COLLECTIONS.map((collection) => {
    const ids = collection.ids(state);
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) duplicates.add(id);
      seen.add(id);
    }
    return {
      collection: collection.name,
      count: ids.length,
      unique: duplicates.size === 0,
      ...(duplicates.size === 0 ? {} : { duplicates: [...duplicates].sort() }),
    };
  });
}

/** One engine-evaluated probe/audit row for the Integrity desk. */
export interface StateProbeAuditRow {
  readonly family: 'unbalanced' | 'post-close' | 'uniqueness';
  readonly ok: boolean;
  readonly detail: string;
}

/**
 * Probe/audit rows the engine can evaluate from the state itself: whether
 * every ledger posting balances, whether a closed period holds postings past
 * its watermark, and whether the identity collections are unique.
 */
export function stateProbeAudit(
  state: FarmState,
): readonly StateProbeAuditRow[] {
  const postings = state.ledger.postings;
  let unbalanced = 0;
  for (const posting of postings) {
    let debits = 0;
    let credits = 0;
    for (const entry of posting.entries) {
      if (entry.direction === 'debit') debits += entry.amountCents;
      else credits += entry.amountCents;
    }
    if (debits !== credits) unbalanced += 1;
  }
  const closedYears = state.ledger.closedYears;
  const hasClosedYear = closedYears !== undefined && closedYears.length > 0;
  const closedStates: readonly number[] = closedYears ?? [];
  const closedYearSet = new Set(closedStates);
  let postClose = 0;
  if (hasClosedYear) {
    const closedAtTick = state.ledger.closedAtTick;
    // `closedAtTick` is the latest seal tick; every posting at or before it
    // belongs to a period that was open when it was made. Anything after it
    // inside a closed year is a mutation of a sealed period.
    postClose =
      closedAtTick === undefined
        ? 0
        : postings.filter(
            (posting) =>
              posting.tick > closedAtTick &&
              closedYearSet.has(clockAtTick(posting.tick).yearIndex),
          ).length;
  } else if (state.ledger.closed === true) {
    const closedAtTick = state.ledger.closedAtTick;
    postClose =
      closedAtTick === undefined
        ? 0
        : postings.filter((posting) => posting.tick > closedAtTick).length;
  }
  const closed = hasClosedYear || state.ledger.closed === true;
  const uniqueness = stateUniquenessChecks(state);
  const duplicated = uniqueness.filter((row) => !row.unique).length;
  return [
    {
      family: 'unbalanced',
      ok: unbalanced === 0,
      detail:
        unbalanced === 0
          ? `${postings.length} postings balance`
          : `${unbalanced} of ${postings.length} postings are unbalanced`,
    },
    {
      family: 'post-close',
      ok: postClose === 0,
      detail: closed
        ? postClose === 0
          ? 'no posting in a closed crop year'
          : `${postClose} postings in a closed crop year`
        : 'ledger period is open',
    },
    {
      family: 'uniqueness',
      ok: duplicated === 0,
      detail:
        duplicated === 0
          ? `${uniqueness.length} collections unique`
          : `${duplicated} of ${uniqueness.length} collections have duplicate ids`,
    },
  ];
}

/**
 * Guards active cash-rent leases against vanished installments or identities.
 * Purpose: fixed and grazing leases must keep two positive due-day amounts so
 * the Night rent sweep and obligation wall cannot silently lose rent.
 * Owner: engine/state/invariants.ts. Sync: mirrors the structure rules and
 * two-installment schedule owned by engine/lease-engine.ts.
 */
function assertLeaseRentObligations(state: FarmState): void {
  for (const lease of state.leases?.agreements ?? []) {
    if (
      lease.landlordId !== undefined &&
      (typeof lease.landlordId !== 'string' || lease.landlordId.length === 0)
    ) {
      throw new TypeError(`lease ${lease.leaseId} has an invalid landlordId`);
    }
    if (lease.terminated) continue;
    const structure = lease.structure ?? 'fixed';
    if (structure === 'flex' || structure === 'crop_share') continue;
    const [first, second] = lease.installments;
    if (
      !Number.isSafeInteger(first) ||
      first <= 0 ||
      !Number.isSafeInteger(second) ||
      second <= 0 ||
      !Number.isSafeInteger(lease.annualRentCents) ||
      lease.annualRentCents !== first + second
    ) {
      throw new TypeError(
        `lease ${lease.leaseId} has a missing rent installment`,
      );
    }
  }
}

/**
 * Validates the installed-field seam on machinery.
 * Purpose: a pivot cannot be bound to a field that does not exist, and an
 * application rate cannot be negative or non-finite, so the capability gate
 * always compares real state. Owner: engine/state/invariants.ts.
 * Sync: stamp only from configure_machine against `state.fields`.
 */
function assertMachineInstallSeam(state: FarmState): void {
  const fieldIds = new Set(state.fields.map((field) => field.id));
  const machineIds = new Set(
    state.machinery.machines.map((machine) => machine.machineId),
  );
  for (const field of state.fields) {
    if (
      field.winterisedMachineId !== undefined &&
      !machineIds.has(field.winterisedMachineId)
    ) {
      throw new TypeError(
        `field ${field.id} winterised by unknown machine ${field.winterisedMachineId}`,
      );
    }
  }
  for (const machine of state.machinery.machines) {
    if (
      machine.installedFieldId !== undefined &&
      !fieldIds.has(machine.installedFieldId)
    ) {
      throw new TypeError(
        `machine ${machine.machineId} installed on unknown field ${machine.installedFieldId}`,
      );
    }
    const rate = machine.applicationRateMmPerHour;
    if (rate !== undefined && (!Number.isFinite(rate) || rate < 0)) {
      throw new TypeError(
        `machine ${machine.machineId} application rate must be finite and non-negative`,
      );
    }
    const sessionCows = machine.parlorSessionCows;
    if (
      sessionCows !== undefined &&
      (!Number.isSafeInteger(sessionCows) || sessionCows < 0)
    ) {
      throw new TypeError(
        `machine ${machine.machineId} parlor session cows must be a non-negative integer`,
      );
    }
  }
}

/** Rejects quantities that must not fall below zero and must stay safe integers. */
function assertNonNegative(state: FarmState): void {
  const fractionalLabels = new Set<string>();
  // Processed goods are minted in fractional kg (quantised to 1/1000 kg by
  // processValueAddedBatch), so their quantity is finite rather than integral.
  // Continuous mass lots are also finite quantities: a 240 kg/day line
  // consumes a fractional slice of a tonne-denominated raw lot (e.g. 0.24 t
  // of sugar beet), and the remainder must stay measurable rather than rounded
  // into a different mass.
  const fractionalMassUnits = new Set([
    'g',
    'kg',
    'lb',
    'cwt',
    't',
    'tonne',
    'short_ton',
  ]);
  for (const lot of state.inventory) {
    if (
      lot.productId.startsWith('processed_') ||
      fractionalMassUnits.has(lot.unit)
    ) {
      fractionalLabels.add(`inventory.${lot.id}.quantity`);
    }
  }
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
      label: 'finance.negativeCashDays',
      value: state.finance.negativeCashDays ?? 0,
    },
    {
      label: 'finance.overdraftDays',
      value: state.finance.overdraftDays ?? 0,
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
    ...state.scheduled.flatMap((item) => [
      { label: `scheduled.${item.id}.dueDay`, value: item.dueDay },
      ...(item.amountCents === null
        ? []
        : [
            {
              label: `scheduled.${item.id}.amountCents`,
              value: item.amountCents,
            },
          ]),
    ]),
    ...state.workOrders.flatMap((order) => {
      const acresLabel = `workOrders.${order.id}.acres`;
      fractionalLabels.add(acresLabel);
      return [
        {
          label: `workOrders.${order.id}.createdTick`,
          value: order.createdTick,
        },
        { label: acresLabel, value: order.acres },
      ];
    }),
    ...state.fields.map((field) => ({
      label: `fields.${field.id}.acres`,
      value: field.acres,
    })),
  ];
  const invalidValues = values.filter(({ label, value }) => {
    if (fractionalLabels.has(label)) {
      return !Number.isFinite(value) || value < 0;
    }
    try {
      assertSafeInteger(value, label);
    } catch {
      return true;
    }
    return value < 0;
  });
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
function assertLand(state: FarmState, context?: StateInvariantContext): void {
  const agreements = state.leases?.agreements ?? [];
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
    // The mortgage balance on the parcel is derived state: it must equal the
    // sum of the parcel-linked term-loan balances, otherwise NAV and the sale
    // payoff disagree about what the parcel owes.
    const loanBalanceCents = (state.finance.termLoans ?? [])
      .filter((loan) => {
        const loanId = landMortgageLoanId(parcel.parcelId);
        return loan.id === loanId || loan.id.startsWith(`${loanId}-`);
      })
      .reduce((total, loan) => total + loan.balanceCents, 0);
    const recordedMortgageCents = parcel.mortgageBalanceCents ?? 0;
    if (recordedMortgageCents !== loanBalanceCents) {
      throw new TypeError(
        `parcel ${parcel.parcelId} mortgage balance ${recordedMortgageCents} does not match its term loans ${loanBalanceCents}`,
      );
    }
  }
  // A catalog parcel's published features belong to the acreage: every field on
  // that parcel must carry them. The CRP reader falls back to the catalog, but
  // the persisted projection is the authoritative state read, so a dropped
  // feature (e.g. `flood_risk`) would silently downgrade flood enforcement.
  const catalogFeatures = context?.parcelFeatures;
  if (catalogFeatures !== undefined) {
    for (const field of state.fields) {
      const expected = catalogFeatures[field.parcelId];
      if (expected === undefined || expected.length === 0) continue;
      const persisted = field.parcelFeatures ?? [];
      for (const feature of expected) {
        if (!persisted.includes(feature)) {
          throw new TypeError(
            `field ${field.id} on parcel ${field.parcelId} is missing catalog feature ${feature}`,
          );
        }
      }
    }
  }
  // Setbacks are bounded state: an out-of-range distance would let an
  // irrigation or manure gate read a distance the catalog can never produce.
  for (const field of state.fields) {
    for (const key of [
      'distanceToWaterM',
      'distanceToWellM',
      'distanceToHouseM',
    ] as const) {
      const value = field[key];
      if (value === undefined) continue;
      if (!Number.isFinite(value) || value < 0 || value > MAX_FIELD_SETBACK_M) {
        throw new TypeError(
          `field ${field.id} setback ${key} ${String(value)} is outside 0..${MAX_FIELD_SETBACK_M}`,
        );
      }
    }
  }
  // A terminated lease that leaves its field behind would hand the acreage
  // back to the farmer rent-free. Whenever a lease agreement references a
  // leased parcel, at least one such agreement must still be active.
  for (const field of state.fields) {
    const parcel = state.land.parcels.find(
      (candidate) => candidate.parcelId === field.parcelId,
    );
    if (parcel?.tenure !== 'leased') continue;
    const related = agreements.filter(
      (agreement) =>
        (agreement.parcelId ?? agreement.leaseId) === parcel.parcelId ||
        agreement.pastureFieldId === field.id,
    );
    if (related.length === 0) continue;
    if (related.some((agreement) => !agreement.terminated)) continue;
    throw new TypeError(
      `leased field ${field.id} on parcel ${parcel.parcelId} has no active lease`,
    );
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
  const closeHistory = market.closeHistory ?? [];
  if (
    closeHistory.length > MARKET_CLOSE_HISTORY_LIMIT ||
    new Set(closeHistory.map((entry) => `${entry.yearIndex}:${entry.day}`))
      .size !== closeHistory.length
  ) {
    throw new TypeError('market close history must be unique and bounded');
  }
  for (const entry of closeHistory) {
    if (
      !Number.isSafeInteger(entry.yearIndex) ||
      entry.yearIndex < 0 ||
      !Number.isSafeInteger(entry.day) ||
      entry.day < 1 ||
      entry.day > 365 ||
      Object.entries(entry.pricesCents).some(
        ([crop, price]) =>
          crop.length === 0 || !Number.isSafeInteger(price) || price <= 0,
      )
    ) {
      throw new TypeError('market close history entry is invalid');
    }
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
    // Carcass-style reconciliation: the physical tendered quantity is the paid
    // quantity plus scale shrink, and the contract quantity is that gross plus
    // any moisture-excused and shortfall quantity. `deliveredQuantity` stays the
    // paid sum; it is never overwritten with the gross.
    const reconciledQuantity =
      contract.deliveredQuantity +
      (contract.scaleShrinkQuantity ?? 0) +
      (contract.moistureRejectedQuantity ?? 0);
    // Excused non-performance (force majeure relief or cancellation) is a
    // closed branch: it carries no delivery, shortfall or money at all.
    const excusedStatus =
      contract.status === 'relieved' || contract.status === 'cancelled';
    const excusedInvalid =
      excusedStatus &&
      (contract.deliveredQuantity !== 0 ||
        contract.shortfallQuantity !== 0 ||
        contract.settlementCents !== 0 ||
        (contract.receivableCents ?? 0) !== 0 ||
        (contract.grossDeliveredQuantity ?? 0) !== 0 ||
        (contract.scaleShrinkQuantity ?? 0) !== 0 ||
        (contract.moistureRejectedQuantity ?? 0) !== 0);
    const contractType = contract.type ?? 'forward';
    const deferredTermsInvalid = excusedStatus
      ? false
      : contractType === 'deferred_pay'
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
      (!excusedStatus &&
        !['open', 'pending_payment', 'settled', 'defaulted'].includes(
          contract.status,
        )) ||
      excusedInvalid ||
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
      (contract.moistureRejectedQuantity ?? 0) < 0 ||
      (contract.moistureRejectedQuantity ?? 0) > contract.quantity ||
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
          reconciledQuantity !== contract.quantity ||
          contract.shortfallQuantity !== 0 ||
          contract.settlementCents === null ||
          (contract.receivableCents ?? 0) <= 0)) ||
      (contract.status === 'settled' &&
        (reconciledQuantity !== contract.quantity ||
          contract.shortfallQuantity !== 0 ||
          contract.settlementCents === null ||
          (contract.receivableCents ?? 0) !== 0)) ||
      (contract.status === 'defaulted' &&
        (contract.shortfallQuantity <= 0 ||
          contract.settlementCents === null)) ||
      (contract.status !== 'open' &&
        !excusedStatus &&
        Math.abs(
          reconciledQuantity + contract.shortfallQuantity - contract.quantity,
        ) > 1e-8)
    ) {
      throw new TypeError(`forward contract ${contract.id} is invalid`);
    }
    contractIds.add(contract.id);
  }
}

/**
 * Rejects duplicate and unsafe futures positions at the Night close. Purpose:
 * a position id identifies one hedge and one margin posting; a count-based id
 * that is re-minted after settlement must fail closed instead of shadowing an
 * older position or double-spending its margin. Owner: state invariants hub.
 * Sync: `market.positions` is the only futures store; `options.positions` is
 * validated separately in the advanced-systems hub.
 */
function assertFuturesPositions(state: FarmState): void {
  const positions = state.market?.positions;
  if (positions === undefined) return;
  if (!Array.isArray(positions)) {
    throw new TypeError('market.positions must be an array');
  }
  const ids = new Set<string>();
  for (const position of positions) {
    if (
      typeof position.id !== 'string' ||
      position.id.length === 0 ||
      ids.has(position.id) ||
      typeof position.crop !== 'string' ||
      position.crop.length === 0 ||
      !Number.isSafeInteger(position.expiryYearIndex) ||
      position.expiryYearIndex < 0 ||
      !Number.isSafeInteger(position.expiryDay) ||
      position.expiryDay < 1 ||
      position.expiryDay > 365 ||
      !Number.isSafeInteger(position.quantityBu) ||
      position.quantityBu <= 0 ||
      (position.side !== 'long' && position.side !== 'short') ||
      !Number.isFinite(position.entryPriceCents) ||
      position.entryPriceCents <= 0 ||
      !Number.isFinite(position.marginCents) ||
      position.marginCents < 0 ||
      (position.markCents !== undefined &&
        (!Number.isFinite(position.markCents) || position.markCents < 0)) ||
      (position.unrealizedCents !== undefined &&
        !Number.isFinite(position.unrealizedCents)) ||
      (position.lastMarkYearIndex !== undefined &&
        (!Number.isSafeInteger(position.lastMarkYearIndex) ||
          position.lastMarkYearIndex < 0)) ||
      (position.lastMarkDay !== undefined &&
        (!Number.isSafeInteger(position.lastMarkDay) ||
          position.lastMarkDay < 1 ||
          position.lastMarkDay > 365)) ||
      (position.marginCallYearIndex !== undefined &&
        (!Number.isSafeInteger(position.marginCallYearIndex) ||
          position.marginCallYearIndex < 0)) ||
      // The cure deadline is `clock.day + FUTURES_MARGIN_CURE_DAYS`, so it can
      // legitimately exceed 365 at year end; bound it by the published cure.
      (position.marginCallDeadlineDay !== undefined &&
        (!Number.isSafeInteger(position.marginCallDeadlineDay) ||
          position.marginCallDeadlineDay < 1 ||
          position.marginCallDeadlineDay > 365 + FUTURES_MARGIN_CURE_DAYS))
    ) {
      throw new TypeError(`future position ${position.id} is invalid`);
    }
    ids.add(position.id);
  }
}
