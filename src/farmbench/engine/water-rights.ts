/** Models irrigation water rights, well yield, pumping energy, and application limits. */

import { match } from 'ts-pattern';
import type { UnknownRecord } from 'type-fest';
import waterCatalogData from '../catalog/data/water/water.json' with {
  type: 'json',
};
import { waterSourceDroughtAvailability } from '../catalog/water.ts';
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import { effectiveGradeForLot } from './drying.ts';
import {
  eventSeverityMagnitude,
  isDroughtEventId,
  isEventActive,
} from './events.ts';
import {
  ignoredLotOutletArgs,
  lotWithdrawalActiveForState,
  refusedLotDisposal,
  type SharedConsumptionOutlet,
  sharedOutletLotBlock,
} from './food-safety.ts';
import {
  DEFAULT_FROST_HARDINESS_C,
  FROST_CROP_HARDINESS_C,
  frostHardinessForCrop,
  isFrostTenderCrop,
} from './frost-hardiness.ts';
import {
  PUMP_DEPENDENT_ORDER_BLOCKED_CODE,
  pumpDependentOrdersGate,
} from './infrastructure-assets.ts';
import { postLedgerEntry } from './ledger.ts';
import { failWorkOrder, type WorkOrderState } from './scheduler/work-orders.ts';
import type { FieldState as FieldStateDecl } from './state/field-state.ts';
import type {
  FarmState,
  FieldState,
  InventoryLotState,
  IrrigationEventState,
  NoticeState,
  WaterAllocationState,
  WaterState,
  WellCapacityState,
} from './state/types.ts';
import {
  normalizedIrrigationEffectiveMm,
  settleVariableIrrigation,
  variableIrrigationFactor,
  withIrrigationSettlement,
} from './variable-irrigation.ts';

declare module './state/field-state.ts' {
  interface FieldState {
    readonly burstUntilDay?: number;
    /**
     * True when the Night burst already posted the engine-authority repair
     * bill, so `repair_burst_pipe` only clears the stamp and never charges twice.
     */
    readonly burstCostPosted?: boolean;
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    readonly ignoredArgs?: readonly string[];
  }
}

/** Field state with the optional burst stamp the water seam persists. */
type PersistedFieldState = FieldStateDecl & {
  readonly burstUntilDay?: number;
  readonly burstCostPosted?: boolean;
};

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Field weather, frost, and pipe hazards]]
/** One Night burst consequence carried to settlement and the field stamp. */
export interface BurstRepairRecord {
  readonly fieldId: string;
  readonly burstUntilDay?: number;
  readonly repairCostCents?: number;
}

/** Minimal catalog water-source contract used by the engine helpers. */
export interface WaterSourceLike {
  readonly id: string;
  readonly sourceType: 'well' | 'surface' | 'reclaimed';
  readonly maxFlowLpm: number;
  readonly annualLimitMl: number;
  readonly energyKwhPerMl: number;
  readonly energyCostCentsPerKwh: number;
}

// @lat: [[land-water#Land, leases, and water#Water rights]]
/** Litres represented by one millimetre of water spread over one acre. */
export const LITRES_PER_ACRE_MM = 4_046.8564224;

/** Litres in one megalitre. */
export const LITRES_PER_ML = 1_000_000;

// @lat: [[land-water#Land, leases, and water]]
/** Provisional implied right for the legacy farmstead well (25 ML/year). */
export const DEFAULT_ANNUAL_LIMIT_ML = 25;

/** Provisional ceiling for a legacy irrigation-well flow (litres per minute). */
export const DEFAULT_WELL_FLOW_LPM = 3_000;

/** Provisional pumping energy per megalitre at perfect efficiency. */
export const DEFAULT_ENERGY_KWH_PER_ML = 30;

/** Proportional pumping-energy uplift at full drought severity (percent). */
export const DROUGHT_ENERGY_UPLIFT_PCT = 35;

/** Provisional electricity price fallback (cents per kWh). */
export const DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12;

/** Default pump efficiency share when a well carries no tested value. */
export const DEFAULT_PUMP_EFFICIENCY = 0.65;

/**
 * Well/pump condition lost per megalitre pumped. Purpose: give well condition
 * a live wear path so `test_well` restores a real degradation instead of
 * always being a pure fee at the 100 cap. Owner: engine/water-rights.ts.
 */
export const WELL_WEAR_PCT_PER_ML = 0.5;

/**
 * Pivot uniformity lost per irrigation pass while a meter is tracked.
 * Purpose: engine-driven nozzle wear replaces the former caller-set value so
 * `servicePivot` is the only restore path. Owner: engine/water-rights.ts.
 */
export const PIVOT_UNIFORMITY_WEAR_PER_PASS = 1;

/** Lowest uniformity a worn pivot is allowed to reach before servicing. */
export const PIVOT_UNIFORMITY_FLOOR_PCT = 50;

/** Maximum bounded irrigation-event history retained on the farm. */
const MAX_IRRIGATION_EVENTS = 400;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

type CatalogWaterSource = Parameters<typeof waterSourceDroughtAvailability>[0];

function catalogWaterSourceForType(
  sourceType: WaterAllocationState['sourceType'],
): CatalogWaterSource | undefined {
  return waterCatalogData.sources.find(
    (source) => source.source_type === sourceType,
  ) as CatalogWaterSource | undefined;
}

function catalogWaterSourceForId(
  sourceId: string | undefined,
): CatalogWaterSource | undefined {
  if (sourceId === undefined) return undefined;
  return waterCatalogData.sources.find((source) => source.id === sourceId) as
    | CatalogWaterSource
    | undefined;
}

/** Allocated megalitres of a held right, honouring the foundation allocation seam. */
function allocatedMlForRight(right: WaterAllocationState): number {
  return Math.max(0, right.allocationMl ?? right.annualLimitMl);
}

/** Curtailment share 0..1 persisted on the right. */
function curtailmentShareForRight(right: WaterAllocationState): number {
  return clamp((right.curtailmentPct ?? 0) / 100, 0, 1);
}

/**
 * Remaining volume of a held right after curtailment, drought cut and use.
 * The drought cut is applied to the annual allocation through the same
 * source-graded availability curve that caps daily well capacity, so a
 * surface right cannot dribble its full annual volume at a drought severity
 * that has already closed the source.
 */
export function remainingMlForRight(
  right: WaterAllocationState,
  droughtSeverity = 0,
): number {
  const availability = droughtAvailabilityForSource(
    right.sourceType,
    droughtSeverity,
    right.sourceId,
  );
  return Math.max(
    0,
    allocatedMlForRight(right) *
      (1 - curtailmentShareForRight(right)) *
      availability -
      right.usedMl,
  );
}

/**
 * Drought availability for one source type, delegated to the catalog's single
 * curve: wells keep pumping at a 25% cut, reclaimed water at 10%, and surface
 * rights fall to zero at their reliability cutoff.
 */
function droughtAvailabilityForSource(
  sourceType: WaterAllocationState['sourceType'],
  droughtSeverity: number,
  sourceId?: string,
): number {
  const severity = clamp(droughtSeverity, 0, 1);
  const source =
    catalogWaterSourceForId(sourceId) ?? catalogWaterSourceForType(sourceType);
  if (source !== undefined) {
    return waterSourceDroughtAvailability(source, severity);
  }
  // Catalog rows may not exist for a source type carried by a legacy or
  // state-seeded right: mirror the catalog's per-type curve so a reclaimed
  // right keeps its 10% cut instead of falling through to the well curve.
  if (sourceType === 'reclaimed') return 1 - severity * 0.1;
  return 1 - severity * 0.25;
}

/**
 * Implied flow of the lazily created legacy well: the held right's deliverable
 * volume spread evenly across the crop year, never above the published default.
 */
function defaultWellCapacityLpm(right: WaterAllocationState): number {
  const deliverableMl =
    allocatedMlForRight(right) * (1 - curtailmentShareForRight(right));
  const continuousLpm =
    (deliverableMl * LITRES_PER_ML) / (DAYS_PER_CROP_YEAR * 1_440);
  if (!(continuousLpm > 0)) return DEFAULT_WELL_FLOW_LPM;
  return Math.min(DEFAULT_WELL_FLOW_LPM, continuousLpm);
}

/** Permit id. */
function permitId(fieldId: string): string {
  return `WR-${fieldId}`;
}

/** Well id. */
function wellId(fieldId: string): string {
  return `WELL-${fieldId}`;
}

/** True when a parcel's published features imply an existing stock-water/irrigation right. */
export function parcelSupportsIrrigation(
  features: readonly string[] | undefined,
): boolean {
  if (features === undefined) return false;
  // home_yard carries the legacy farmstead well; pivot parcels carry a full right.
  return (
    features.includes('irrigation_pivot') || features.includes('home_yard')
  );
}

/** Applies the yearly allocation reset once per crop year. */
function normalizeWater(
  water: WaterState,
  yearIndex: number,
  day = 1,
): WaterState {
  if (
    water.lastIrrigationYearIndex === yearIndex &&
    water.lastIrrigationDay !== undefined
  ) {
    return water;
  }
  return {
    ...water,
    rights: (water.rights ?? []).map((right) => ({ ...right, usedMl: 0 })),
    lastIrrigationYearIndex: yearIndex,
    lastIrrigationDay: water.lastIrrigationDay ?? day,
  };
}

/**
 * Read-only year rollover for status readouts: use belongs to the current crop
 * year only, so a `usedMl` stamped in an earlier crop year is reported as zero
 * without mutating state. A state that has not been year-stamped yet (a
 * hand-built or mid-first-season fixture) keeps its use, matching the write
 * path's once-per-year normalisation. Never writes state.
 */
export function normalisedWaterForYear(
  water: WaterState | undefined,
  yearIndex: number,
  day = 1,
): WaterState {
  if (water === undefined) {
    return { rights: [], wells: [], irrigationEvents: [] };
  }
  if (
    water.lastIrrigationYearIndex === undefined ||
    water.lastIrrigationYearIndex === yearIndex
  ) {
    return water;
  }
  return normalizeWater(water, yearIndex, day);
}

/** Default right. */
function defaultRight(
  field: FieldState,
  yearIndex: number,
): WaterAllocationState {
  return {
    id: permitId(field.id),
    sourceType: 'well',
    implicit: true,
    acres: field.acres,
    annualLimitMl: DEFAULT_ANNUAL_LIMIT_ML,
    usedMl: 0,
    priorityYear: yearIndex,
  };
}

/** Default well. */
function defaultWell(
  field: FieldState,
  right: WaterAllocationState,
): WellCapacityState {
  return {
    id: wellId(field.id),
    waterRightId: right.id,
    capacityLpm: defaultWellCapacityLpm(right),
    pumpEfficiency: DEFAULT_PUMP_EFFICIENCY,
    energyKwhPerMl: DEFAULT_ENERGY_KWH_PER_ML,
    condition: 100,
  };
}

/** Structured resolved field water exchanged between water rights callers. */
export interface ResolvedFieldWater {
  readonly water: WaterState;
  readonly right: WaterAllocationState;
  readonly well: WellCapacityState;
}

/**
 * Resolves (and lazily creates) the field's right and well. A purchased right
 * survives without parcel features; an unlisted parcel without a right returns
 * undefined, which blocks irrigation.
 */
export function ensureFieldWater(
  water: WaterState | undefined,
  field: FieldState,
  yearIndex: number,
  parcelFeatures?: readonly string[],
  day = 1,
): ResolvedFieldWater | undefined {
  let next: WaterState = normalizeWater(
    water ?? { rights: [], wells: [], irrigationEvents: [] },
    yearIndex,
    day,
  );
  const rights = [...(next.rights ?? [])];
  const wells = [...(next.wells ?? [])];
  const rightIndex = rights.findIndex(
    (right) => right.id === permitId(field.id),
  );
  let right = rightIndex >= 0 ? rights[rightIndex] : undefined;
  if (right === undefined) {
    if (!parcelSupportsIrrigation(parcelFeatures)) return undefined;
    right = defaultRight(field, yearIndex);
    rights.push(right);
  } else {
    // A held right never overrides an explicitly unserviced parcel: an
    // explicit feature list without pivot/home_yard is refused, while an
    // absent list (legacy save) keeps compatibility.
    if (
      parcelFeatures !== undefined &&
      !parcelSupportsIrrigation(parcelFeatures)
    ) {
      return undefined;
    }
    if (
      right.expiresYearIndex !== undefined &&
      right.expiresYearIndex <= yearIndex
    ) {
      return undefined;
    }
  }
  const wellIndex = wells.findIndex((well) => well.id === wellId(field.id));
  let well = wellIndex >= 0 ? wells[wellIndex] : undefined;
  if (well === undefined) {
    well = defaultWell(field, right);
    wells.push(well);
  }
  next = { ...next, rights, wells };
  return { water: next, right, well };
}

/**
 * Adds a purchased catalog right and matching well for a field.
 * Purpose: one non-destructive write of a priced right and its capacity seam.
 * Owner: engine/water-rights.ts. Sync: capacity must be finite and >0 because
 * `assertWater` rejects a zero-capacity well at every state boundary; callers
 * must reject a drought-unavailable source before reaching this write.
 */
export function acquireWaterRight(
  water: WaterState | undefined,
  field: FieldState,
  source: WaterSourceLike,
  yearIndex: number,
  years = 1,
  day = 1,
  capacityLpm?: number,
): ResolvedFieldWater {
  if (
    capacityLpm !== undefined &&
    (!Number.isFinite(capacityLpm) || capacityLpm <= 0)
  ) {
    throw new RangeError('purchased well capacity must be finite and positive');
  }
  const base = normalizeWater(
    water ?? { rights: [], wells: [], irrigationEvents: [] },
    yearIndex,
    day,
  );
  const priorRight = (base.rights ?? []).find(
    (candidate) => candidate.id === permitId(field.id),
  );
  const right: WaterAllocationState = {
    id: permitId(field.id),
    sourceType: source.sourceType,
    sourceId: source.id,
    acres: field.acres,
    annualLimitMl: source.annualLimitMl,
    usedMl: Math.min(priorRight?.usedMl ?? 0, source.annualLimitMl),
    priorityYear: priorRight?.priorityYear ?? yearIndex,
    expiresYearIndex: yearIndex + Math.max(1, years),
  };
  const well: WellCapacityState = {
    id: wellId(field.id),
    waterRightId: right.id,
    capacityLpm: capacityLpm ?? source.maxFlowLpm,
    pumpEfficiency: DEFAULT_PUMP_EFFICIENCY,
    energyKwhPerMl: source.energyKwhPerMl,
    condition: 100,
  };
  return {
    water: {
      ...base,
      rights: [
        ...(base.rights ?? []).filter((candidate) => candidate.id !== right.id),
        right,
      ],
      wells: [
        ...(base.wells ?? []).filter((candidate) => candidate.id !== well.id),
        well,
      ],
    },
    right,
    well,
  };
}

// @lat: [[land-water#Land, leases, and water#Irrigation timing]]
/**
 * Well capacity expressed as millimetres of applied depth over the requested acres.
 * Purpose: the single transient drought discount shared by feasibility and
 * settlement. Owner: engine/water-rights.ts. Sync: design capacity is permanent
 * positive state; a zero/NaN capacity is a rejected invariant, not a dry well.
 */
export function wellCapacityMm(
  well: WellCapacityState,
  acres: number,
  droughtSeverity = 0,
  sourceType: WaterAllocationState['sourceType'] = 'well',
  sourceId?: string,
): number {
  if (!Number.isFinite(well.capacityLpm) || well.capacityLpm <= 0) {
    throw new RangeError('well capacity must be finite and positive');
  }
  if (!Number.isFinite(acres) || acres <= 0) return 0;
  const condition = clamp(well.condition ?? 100, 0, 100) / 100;
  const availability = droughtAvailabilityForSource(
    sourceType,
    droughtSeverity,
    sourceId,
  );
  const litresPerDay =
    Math.max(0, well.capacityLpm) * 1_440 * condition * availability;
  return litresPerDay / (acres * LITRES_PER_ACRE_MM);
}

/**
 * Drought severity in 0..1 from the active farm events, persisted climate
 * regime and clock. Purpose: drives the published graded cuts once, for advice
 * and settlement. Owner: engine/water-rights.ts. Sync: the event-present flag
 * or a drought climate regime is the gate, the event's severity band (with
 * compound amplification) or the regime baseline (0.4 + 0.6 * severity) is the
 * magnitude, and the larger of the two wins; an absent event in a non-drought
 * regime stays 0 and the shipped high-severity drought event stays 1.
 */
export function droughtSeverityForState(state: FarmState): number {
  const regime = state.climate?.regime;
  const regimeBaseline =
    regime?.kind === 'drought'
      ? clamp(0.4 + 0.6 * clamp(regime.severity ?? 1, 0, 1), 0, 1)
      : 0;
  const active = state.events.filter(
    (event) =>
      isDroughtEventId(event.eventId) &&
      event.startTick <= state.clock.ticks &&
      state.clock.ticks < event.expiresAtTick,
  );
  const eventMagnitude =
    active.length === 0
      ? 0
      : Math.max(
          ...active.map((event) => clamp(eventSeverityMagnitude(event), 0, 1)),
        );
  return Math.max(eventMagnitude, regimeBaseline);
}

/**
 * Caller keys that cannot relabel drought, contamination, grade or price truth
 * at any crop/water-dependent outlet. Purpose: one published override surface
 * so a forged grade, moisture reading, buyer or price is refused and echoed,
 * never settled. Owner: engine/water-rights.
 */
export const WATER_OUTLET_OVERRIDE_KEYS: readonly string[] = [
  'assertedGrade',
  'asserted_grade',
  'grade',
  'gradeOverride',
  'moisturePct',
  'moistureReadingMm',
  'droughtSeverity',
  'price',
  'priceCents',
  'assertedPrice',
  'buyer',
  'buyerId',
];

/** Echoes caller override keys an outlet refuses to honour. */
export function ignoredWaterOutletArgs(
  args: Record<string, unknown> | undefined,
): readonly string[] {
  if (args === undefined) return [];
  return Array.from(
    new Set([
      ...ignoredLotOutletArgs(args),
      ...WATER_OUTLET_OVERRIDE_KEYS.filter((key) => args[key] !== undefined),
    ]),
  );
}

/**
 * Grade ceiling for a drought-stressed lot from persisted severity only.
 * Purpose: every alternate outlet reads the same clamp as settlement; a caller
 * cannot raise the grade by naming a different buyer or passing a grade key.
 * Owner: engine/water-rights. Sync: severity clamps to 0..1, returned grade is
 * a published unsound/sample label only.
 */
export function droughtLotGradeCeiling(
  severity: number,
  grade?: string,
): string {
  const bounded = Number.isFinite(severity) ? clamp(severity, 0, 1) : 0;
  if (bounded >= 1) return 'condemned';
  if (bounded >= 0.6) return 'sample';
  return typeof grade === 'string' && grade.length > 0 ? grade : 'US No. 1';
}

/** Structured input to the shared drought/contamination outlet gate. */
export interface DroughtOutletLotInput {
  readonly lot: InventoryLotState;
  readonly clock: SimClock;
  readonly state: FarmState;
  readonly outlet: SharedConsumptionOutlet;
  readonly overrides?: UnknownRecord;
  readonly seed?: string;
}

/** Result of the shared drought/contamination outlet gate. */
export interface DroughtOutletLotBlock {
  readonly allowed: boolean;
  readonly code: 'OK' | 'LOT_BLOCKED';
  readonly outlet: SharedConsumptionOutlet;
  readonly grade: string;
  readonly severity: number;
  readonly dockFactor: number;
  readonly payableMultiplier: number;
  readonly disposalCostCents: number;
  readonly enablingTool: string;
  readonly ignoredArgs: readonly string[];
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Shared outlet refusals]]
/**
 * One gate for drought-damaged or contaminated lots at every alternate outlet:
 * severity and lot truth come from state, caller keys are echoed, and a refused
 * lot pays zero while sound lots keep a bounded drought dock.
 */
export function droughtOutletLotBlock(
  input: DroughtOutletLotInput,
): DroughtOutletLotBlock {
  const severity = clamp(droughtSeverityForState(input.state), 0, 1);
  const ignoredArgs = ignoredWaterOutletArgs(input.overrides);
  // The advisory must quote the grade the lot will actually settle at, so a
  // wet-held or PHI-downgraded `sample` lot is not reported as its stale
  // persisted label.
  const baseGrade = effectiveGradeForLot(input.lot);
  const grade = droughtLotGradeCeiling(severity, baseGrade);
  const gated = sharedOutletLotBlock(
    { ...input.lot, grade },
    input.clock,
    input.outlet,
    {
      state: input.state,
      withdrawalActive: lotWithdrawalActiveForState(input.state, input.lot),
      ...(input.seed === undefined ? {} : { seed: input.seed }),
    },
  );
  if (gated !== null) {
    const disposal = refusedLotDisposal(gated, ignoredArgs);
    return {
      allowed: false,
      code: 'LOT_BLOCKED',
      outlet: input.outlet,
      grade,
      severity,
      dockFactor: 0,
      payableMultiplier: 0,
      disposalCostCents: disposal?.disposalCostCents ?? 0,
      enablingTool: disposal?.enablingTool ?? 'get_inventory',
      ignoredArgs,
    };
  }
  const dockFactor = 1 - clamp(severity * 0.5, 0, 0.5);
  return {
    allowed: true,
    code: 'OK',
    outlet: input.outlet,
    grade,
    severity,
    dockFactor,
    payableMultiplier: dockFactor,
    disposalCostCents: 0,
    enablingTool: 'get_inventory',
    ignoredArgs,
  };
}

/** Named alternate outlets carried by the advisory decision set. */
export type DroughtOutletName =
  | 'sale'
  | 'donation'
  | 'feedDiversion'
  | 'customIrrigation'
  | 'insurance'
  | 'salvage'
  | 'collateral';

/** Per-outlet lot selection accepted by `resolveDroughtOutlets`. */
export interface DroughtOutletLotDefinition {
  readonly lot?: InventoryLotState;
  readonly lotId?: string;
  readonly productId?: string;
  readonly overrides?: UnknownRecord;
}

/** Typed per-outlet lot definitions; every key is optional and default-safe. */
export type DroughtOutletDefinitions = Readonly<
  Partial<
    Record<
      DroughtOutletName,
      InventoryLotState | string | DroughtOutletLotDefinition
    >
  >
>;

/** Typed drought decisions, one per published alternate outlet. */
export type DroughtOutletDecisions = Readonly<
  Record<DroughtOutletName, DroughtOutletLotBlock>
>;

const DROUGHT_OUTLET_NAMES: readonly DroughtOutletName[] = [
  'sale',
  'donation',
  'feedDiversion',
  'customIrrigation',
  'insurance',
  'salvage',
  'collateral',
];

const DROUGHT_OUTLET_TARGETS: Readonly<
  Record<DroughtOutletName, SharedConsumptionOutlet>
> = {
  sale: 'neighbour_sale',
  donation: 'donation',
  feedDiversion: 'feed_diversion',
  customIrrigation: 'custom_slaughter',
  insurance: 'insurance',
  salvage: 'salvage',
  collateral: 'collateral',
};

function isInventoryLot(value: unknown): value is InventoryLotState {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'productId' in value
  );
}

function asDefinitionMap(defs: unknown): Record<string, unknown> {
  if (Array.isArray(defs)) {
    const first = defs[0];
    return isInventoryLot(first) ? { sale: first } : {};
  }
  if (typeof defs !== 'object' || defs === null) return {};
  return defs as Record<string, unknown>;
}

/**
 * Resolves the shared drought lot gate as an advisory-only decision set: pure, no
 * notice or ledger write, and a missing lot defaults to a refusal with zero payable.
 */
export function resolveDroughtOutlets(
  state: FarmState,
  clock: SimClock,
  defs: unknown = {},
  seed?: string,
): DroughtOutletDecisions {
  const severity = droughtSeverityForState(state);
  const definitions = asDefinitionMap(defs);
  const fallbackLot = state.inventory[0];
  const decisions = {} as Record<DroughtOutletName, DroughtOutletLotBlock>;
  for (const name of DROUGHT_OUTLET_NAMES) {
    const definition: unknown = definitions[name];
    let lot: InventoryLotState | undefined;
    let overrides: Record<string, unknown> | undefined;
    if (typeof definition === 'string') {
      lot = state.inventory.find((candidate) => candidate.id === definition);
    } else if (isInventoryLot(definition)) {
      lot = definition;
    } else if (definition !== undefined && typeof definition === 'object') {
      const structured = definition as DroughtOutletLotDefinition;
      overrides = structured.overrides;
      lot =
        structured.lot ??
        state.inventory.find((candidate) =>
          structured.lotId !== undefined
            ? candidate.id === structured.lotId
            : structured.productId !== undefined &&
              candidate.productId === structured.productId,
        );
    }
    lot = lot ?? fallbackLot;
    const outlet = DROUGHT_OUTLET_TARGETS[name];
    decisions[name] =
      lot === undefined
        ? {
            allowed: false,
            code: 'LOT_BLOCKED',
            outlet,
            grade: droughtLotGradeCeiling(severity),
            severity,
            dockFactor: 0,
            payableMultiplier: 0,
            disposalCostCents: 0,
            enablingTool: 'get_inventory',
            ignoredArgs: ignoredWaterOutletArgs(overrides),
          }
        : droughtOutletLotBlock({
            lot,
            clock,
            state,
            outlet,
            ...(overrides === undefined ? {} : { overrides }),
            ...(seed === undefined ? {} : { seed }),
          });
  }
  return decisions;
}

/** Litres already pumped on a field for the current day. */
function pumpedTodayLitres(
  water: WaterState,
  fieldId: string,
  yearIndex: number,
  day: number,
): number {
  return (water.irrigationEvents ?? [])
    .filter(
      (event) =>
        event.fieldId === fieldId &&
        event.yearIndex === yearIndex &&
        event.day === day,
    )
    .reduce((total, event) => total + event.volumeMl * LITRES_PER_ML, 0);
}

/** Structured irrigation feasibility input exchanged between water rights callers. */
export interface IrrigationFeasibilityInput {
  readonly water?: WaterState;
  readonly field: FieldState;
  readonly mm: number;
  readonly acres: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly parcelFeatures?: readonly string[];
  /** Transient drought cut used at order time; defaults to no drought. */
  readonly droughtSeverity?: number;
}

/** Named irrigation feasibility variant used across water rights. */
export type IrrigationFeasibility =
  | {
      readonly ok: true;
      readonly water: WaterState;
      readonly right: WaterAllocationState;
      readonly well: WellCapacityState;
      readonly effectiveMm: number;
      readonly remainingRightMm: number;
      readonly capacityMm: number;
    }
  | {
      readonly ok: false;
      readonly code:
        | 'NO_WATER_RIGHT'
        | 'WATER_RIGHT_EXPIRED'
        | 'WATER_RIGHT_ACREAGE_EXCEEDED'
        | 'WATER_RIGHT_EXCEEDED'
        | 'SOURCE_UNAVAILABLE_DROUGHT'
        | 'WELL_CAPACITY_EXCEEDED'
        | 'PIPE_BURST_ACTIVE'
        | 'SOIL_SATURATED'
        | 'BELOW_WILTING_POINT';
      readonly data: Record<string, unknown>;
    };

// @lat: [[weather#Weather and climate#Field weather]]
/** Checks an irrigation request against the permit and the well before scheduling. */
export function checkIrrigationFeasibility(
  input: IrrigationFeasibilityInput,
): IrrigationFeasibility {
  if (!Number.isFinite(input.mm) || input.mm <= 0) {
    throw new RangeError('irrigation depth must be finite and positive');
  }
  if (
    !Number.isFinite(input.acres) ||
    input.acres <= 0 ||
    input.acres > input.field.acres + 1e-9
  ) {
    throw new RangeError('irrigated acres must be finite and on the field');
  }
  // Single burst-pipe gate shared with soil-water settlement: a burst system
  // is refused here with the same stamp `applyIrrigateCompletion` reads.
  const burstGate = pipeBurstIrrigationGate(input.field, {
    yearIndex: input.yearIndex,
    day: input.day,
    phase: 'afternoon',
    ticks: 0,
  });
  if (burstGate.blocked) {
    return {
      ok: false,
      code: burstGate.code,
      data: {
        ...burstGate.data,
        reason: 'irrigation system is out of service after a winter burst',
      },
    };
  }
  const resolved = ensureFieldWater(
    input.water,
    input.field,
    input.yearIndex,
    input.parcelFeatures,
    input.day,
  );
  if (resolved === undefined) {
    // An expired held right is a distinct condition from never holding one: it
    // matches the code `applyIrrigateCompletion` and the observation use, so
    // order time and settlement speak the same refusal for the same state.
    const heldRight = (input.water?.rights ?? []).find(
      (candidate) => candidate.id === permitId(input.field.id),
    );
    const expired =
      heldRight?.expiresYearIndex !== undefined &&
      heldRight.expiresYearIndex <= input.yearIndex;
    if (expired) {
      return {
        ok: false,
        code: 'WATER_RIGHT_EXPIRED',
        data: {
          fieldId: input.field.id,
          permitId: permitId(input.field.id),
          expiresYearIndex: heldRight?.expiresYearIndex,
          reason: 'water right expired',
          enablingTool: 'buy_water_right',
          remedies: ['buy_water_right'],
        },
      };
    }
    return {
      ok: false,
      code: 'NO_WATER_RIGHT',
      data: {
        fieldId: input.field.id,
        reason: 'no water right on this field',
        enablingTool: 'buy_water_right',
        remedies: ['buy_water_right'],
      },
    };
  }
  const { water, right, well } = resolved;
  // Soil-water gates before any permit/well accounting: saturated soil cannot
  // take another pass, and a bare field already below wilting point has no
  // living crop to reward the water. Both rejections leave state untouched.
  const soil = input.field.soil;
  if (soil !== undefined && soil.waterMm >= soil.fieldCapacityMm - 1e-9) {
    return {
      ok: false,
      code: 'SOIL_SATURATED',
      data: {
        fieldId: input.field.id,
        waterMm: soil.waterMm,
        fieldCapacityMm: soil.fieldCapacityMm,
        reason: 'soil is already at field capacity',
        enablingTool: null,
        remedies: ['wait_for_et', 'wait_for_drainage'],
      },
    };
  }
  if (
    soil !== undefined &&
    soil.wiltingPointMm !== undefined &&
    soil.waterMm < soil.wiltingPointMm &&
    input.field.cropStand === undefined
  ) {
    return {
      ok: false,
      code: 'BELOW_WILTING_POINT',
      data: {
        fieldId: input.field.id,
        waterMm: soil.waterMm,
        wiltingPointMm: soil.wiltingPointMm,
        reason: 'no standing crop to irrigate below wilting point',
        enablingTool: 'plant_field',
        remedies: ['plant_field'],
      },
    };
  }
  if (input.acres > right.acres + 1e-9) {
    return {
      ok: false,
      code: 'WATER_RIGHT_ACREAGE_EXCEEDED',
      data: {
        fieldId: input.field.id,
        permitId: right.id,
        permittedAcres: right.acres,
        requestedAcres: input.acres,
        enablingTool: 'buy_water_right',
        remedies: ['buy_water_right'],
        reason:
          'the right covers fewer acres than requested; buy a whole-field right',
      },
    };
  }
  const droughtSeverity = clamp(input.droughtSeverity ?? 0, 0, 1);
  const droughtAvailability = droughtAvailabilityForSource(
    right.sourceType,
    droughtSeverity,
    right.sourceId,
  );
  if (droughtAvailability <= 0) {
    return {
      ok: false,
      code: 'SOURCE_UNAVAILABLE_DROUGHT',
      data: {
        fieldId: input.field.id,
        permitId: right.id,
        sourceType: right.sourceType,
        droughtSeverity,
        availabilityFactor: droughtAvailability,
        enablingTool: 'get_water_status',
        remedies: ['wait_for_drought_end', 'switch_source'],
        reason:
          'the active drought has closed this source; wait for the drought to end or switch source',
      },
    };
  }
  const remainingRightMm =
    (remainingMlForRight(right, droughtSeverity) * LITRES_PER_ML) /
    (input.acres * LITRES_PER_ACRE_MM);
  if (input.mm > remainingRightMm + 1e-9) {
    return {
      ok: false,
      code: 'WATER_RIGHT_EXCEEDED',
      data: {
        fieldId: input.field.id,
        permitId: right.id,
        remainingMm: remainingRightMm,
        requestedMm: input.mm,
        enablingTool: 'buy_water_right',
        remedies: ['wait_for_next_crop_year', 'buy_larger_limit_source'],
        reason:
          'annual allocation is exhausted; wait for the crop-year reset or buy a larger-limit source',
      },
    };
  }
  const capacityMm =
    wellCapacityMm(
      well,
      input.acres,
      droughtSeverity,
      right.sourceType,
      right.sourceId,
    ) -
    pumpedTodayLitres(water, input.field.id, input.yearIndex, input.day) /
      (input.acres * LITRES_PER_ACRE_MM);
  if (input.mm > capacityMm + 1e-9) {
    const droughtCurtailed = droughtAvailability < 1;
    return {
      ok: false,
      code: 'WELL_CAPACITY_EXCEEDED',
      data: {
        fieldId: input.field.id,
        wellId: well.id,
        remainingCapacityMm: Math.max(0, capacityMm),
        requestedMm: input.mm,
        suggestedMm: Math.max(0, Math.floor(capacityMm * 100) / 100),
        enablingTool: droughtCurtailed ? 'get_water_status' : 'irrigate_field',
        remedies: droughtCurtailed
          ? ['reduce_mm', 'split_across_days', 'wait_for_drought_end']
          : ['reduce_mm', 'split_across_days'],
        reason:
          right.sourceType === 'surface'
            ? 'surface source cannot deliver the requested depth today; reduce the pass, split it across days, or wait out the drought cut'
            : 'well cannot deliver the requested depth today; reduce the pass, split it across days, or wait out the drought cut',
      },
    };
  }
  return {
    ok: true,
    water,
    right,
    well,
    effectiveMm: input.mm,
    remainingRightMm,
    capacityMm,
  };
}

/** Converts an applied depth over acres into litres. */
export function irrigationVolumeLitres(mm: number, acres: number): number {
  if (!Number.isFinite(mm) || mm < 0) {
    throw new RangeError('irrigation depth must be finite and non-negative');
  }
  if (!Number.isFinite(acres) || acres < 0) {
    throw new RangeError('irrigation acres must be finite and non-negative');
  }
  return mm * acres * LITRES_PER_ACRE_MM;
}

/** Multiplier applied to pumping energy for the active drought severity. */
export function droughtEnergyUpliftFactor(droughtSeverity = 0): number {
  return 1 + (DROUGHT_ENERGY_UPLIFT_PCT / 100) * clamp(droughtSeverity, 0, 1);
}

/** Pumping energy for an irrigation pass in kWh. */
export function irrigationEnergyKwh(input: {
  readonly mm: number;
  readonly acres: number;
  readonly well?: Pick<WellCapacityState, 'pumpEfficiency' | 'energyKwhPerMl'>;
  readonly droughtSeverity?: number;
}): number {
  const litres = irrigationVolumeLitres(input.mm, input.acres);
  const efficiency = clamp(
    input.well?.pumpEfficiency ?? DEFAULT_PUMP_EFFICIENCY,
    0.05,
    1,
  );
  const energyPerMl = input.well?.energyKwhPerMl ?? DEFAULT_ENERGY_KWH_PER_ML;
  if (!Number.isFinite(energyPerMl) || energyPerMl < 0) {
    throw new RangeError('pumping energy must be finite and non-negative');
  }
  return (
    (litres / LITRES_PER_ML) *
    (energyPerMl / efficiency) *
    droughtEnergyUpliftFactor(input.droughtSeverity)
  );
}

/** Irrigation energy cost in whole cents. */
export function irrigationEnergyCostCents(input: {
  readonly mm: number;
  readonly acres: number;
  readonly well?: Pick<WellCapacityState, 'pumpEfficiency' | 'energyKwhPerMl'>;
  readonly electricityCentsPerKwh?: number;
  readonly droughtSeverity?: number;
}): number {
  const price =
    input.electricityCentsPerKwh ?? DEFAULT_ELECTRICITY_CENTS_PER_KWH;
  if (!Number.isFinite(price) || price < 0) {
    throw new RangeError('electricity price must be finite and non-negative');
  }
  const cost = Math.round(irrigationEnergyKwh(input) * price);
  if (!Number.isSafeInteger(cost) || cost < 0) {
    throw new RangeError('irrigation energy cost is invalid');
  }
  return cost;
}

/** Growth-stage water-value weights: the peak week is the yield (B5.1). */
export const IRRIGATION_STAGE_WEIGHTS: Readonly<Record<string, number>> = {
  'corn:flowering': 1.5,
  'corn:grain_fill': 1.25,
  'corn_early:flowering': 1.5,
  'corn_early:grain_fill': 1.25,
  'soybean:grain_fill': 1.4,
  'soybean:flowering': 1.2,
  'potato:grain_fill': 1.4,
  'potato:flowering': 1.2,
  'sugar_beet:vegetative': 1.3,
  'sugar_beet:flowering': 1.15,
  'canola:flowering': 1.4,
  'canola:grain_fill': 1.15,
};

/**
 * Crop-independent stage bands shared by every stand: seedlings waterlog
 * easily (0.7) and mature/failed stands carry little yield value (0.5).
 */
export const IRRIGATION_STAGE_FALLBACK_WEIGHTS: Readonly<
  Record<string, number>
> = {
  planted: 0.7,
  emergence: 0.7,
  mature: 0.5,
  failed: 0.5,
};

/**
 * Water-value weight for a crop at a growth stage. Seedlings waterlog easily
 * (0.7); named peaks (tasseling, pod fill, bulking, canopy, flowering) score
 * above 1 so the same mm inside the peak window is worth more.
 */
export function irrigationStageWeight(
  cropId: string | undefined,
  stage: string | undefined,
): number {
  if (cropId === undefined || stage === undefined) return 1;
  const peak = IRRIGATION_STAGE_WEIGHTS[`${cropId}:${stage}`];
  if (peak !== undefined) return peak;
  return IRRIGATION_STAGE_FALLBACK_WEIGHTS[stage] ?? 1;
}

/** Structured irrigation window advice exchanged between water rights callers. */
export interface IrrigationWindowAdvice {
  readonly weight: number;
  readonly inPeakWindow: boolean;
  readonly peakStages: readonly string[];
  /** Every named stage weight for this crop, keyed by bare stage name. */
  readonly stageWeights: Readonly<Record<string, number>>;
}

/**
 * Irrigation-window advice for scouting/field status: the water-value weight
 * at the stand's current stage plus the crop's named peak stages, so the
 * same mm can be aimed at the peak window instead of spent beside it.
 */
export function irrigationWindowAdvice(
  cropId: string | undefined,
  stage: string | undefined,
): IrrigationWindowAdvice {
  const weight = irrigationStageWeight(cropId, stage);
  const prefix = cropId === undefined ? undefined : `${cropId}:`;
  const cropWeights =
    prefix === undefined
      ? []
      : Object.entries(IRRIGATION_STAGE_WEIGHTS).filter(([key]) =>
          key.startsWith(prefix),
        );
  // Publish the full ladder: the crop-independent fallback bands are part of
  // the same advice an agent reads to time a pass, not hidden in the helper.
  const stageWeights = {
    ...IRRIGATION_STAGE_FALLBACK_WEIGHTS,
    ...Object.fromEntries(
      cropWeights.map(([key, value]) => [
        key.slice(prefix === undefined ? 0 : prefix.length),
        value,
      ]),
    ),
  } as Readonly<Record<string, number>>;
  const peakStages = Object.entries(stageWeights)
    .filter(([, value]) => value > 1)
    .map(([stageName]) => stageName)
    .sort();
  return { weight, inPeakWindow: weight > 1, peakStages, stageWeights };
}

/**
 * Uniformity at/above which a maintained pivot delivers the full pass, below
 * which clogged nozzles under-water the circle. Purpose: the service band the
 * pivot service repairs up to; only an irrigation controller can tune beyond it.
 */
export const PIVOT_MAINTAINED_UNIFORMITY_PCT = 85;

/**
 * Extra delivered-water efficiency available only above the maintained band, at
 * 100% uniformity. Purpose: give the irrigation controller a benefit the cheap
 * pivot service cannot supply (85% -> 1.0, 100% -> 1 + this bonus).
 */
export const PIVOT_TOP_UNIFORMITY_BONUS = 0.1;

/**
 * Pivot uniformity factor from the nozzle/uniformity state. A maintained pivot
 * (85%+) delivers the full pass; clogged nozzles water half the circle for a
 * month (down to a 0.5 floor). A pivot tuned to the top of the band (100%)
 * delivers up to {@link PIVOT_TOP_UNIFORMITY_BONUS} more effective water than a
 * repaired pivot can, which is the irrigation controller's distinct benefit.
 */
export function pivotUniformityFactor(uniformityPct: number | undefined): {
  readonly factor: number;
  readonly clogged: boolean;
} {
  if (uniformityPct === undefined) return { factor: 1, clogged: false };
  if (
    !Number.isFinite(uniformityPct) ||
    uniformityPct < 0 ||
    uniformityPct > 100
  ) {
    throw new RangeError('pivot uniformity must be within 0-100');
  }
  if (uniformityPct >= PIVOT_MAINTAINED_UNIFORMITY_PCT) {
    const headroom =
      (uniformityPct - PIVOT_MAINTAINED_UNIFORMITY_PCT) /
      (100 - PIVOT_MAINTAINED_UNIFORMITY_PCT);
    return {
      factor:
        Math.round(
          (1 +
            Math.min(1, Math.max(0, headroom)) * PIVOT_TOP_UNIFORMITY_BONUS) *
            1000,
        ) / 1000,
      clogged: false,
    };
  }
  const factor = Math.max(0.5, 0.55 + uniformityPct / 200);
  return {
    factor: Math.round(factor * 1000) / 1000,
    clogged: uniformityPct < 70,
  };
}

/** Walk-the-pivot inspection outcome: what the walk finds, by zone. */
export function walkPivotInspection(uniformityPct: number | undefined): {
  readonly clogged: boolean;
  readonly underWateredShare: number;
  readonly recommendation: string;
} {
  const { clogged } = pivotUniformityFactor(uniformityPct);
  if (!clogged) {
    return {
      clogged: false,
      underWateredShare: 0,
      recommendation: 'uniformity acceptable: re-walk quarterly in season',
    };
  }
  const pct = uniformityPct ?? 0;
  return {
    clogged: true,
    underWateredShare:
      Math.round(((PIVOT_MAINTAINED_UNIFORMITY_PCT - pct) / 100) * 100) / 100,
    recommendation:
      'clean/replace nozzles and fix the half-watered arc the same day',
  };
}

// @lat: [[land-water#Land, leases, and water#Irrigation hazards and frost]]
/** Hard-freeze deadline: irrigation must be winterised before this crop-year day. */
export const WINTERISATION_DEADLINE_DAY = 280;

/**
 * Provisional winterisation service fee (cents, estimate/low) for the priced
 * close-out; kept below `BURST_PIPE_REPAIR_COST_CENTS`.
 */
export const WINTERISATION_COST_CENTS = 6_000;

/** Provisional burst-pipe/pump repair bill when winterisation is skipped (cents). */
export const BURST_PIPE_REPAIR_COST_CENTS = 65_000;

/** Crop-year days an irrigation system stays out of service after a burst. */
export const BURST_REPAIR_WINDOW_DAYS = 21;

/** Absolute day used for persisted burst deadlines and activity checks. */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/** Structured winterisation status exchanged between water rights callers. */
export interface WinterisationStatus {
  readonly winterised: boolean;
  readonly overdue: boolean;
  readonly dueDay: number;
}

/**
 * Winterisation state for a field's irrigation system: only a stamp from the
 * current crop year stands the burst check down, and one writer stamps it.
 */
export function winterisationStatus(input: {
  readonly winterisedYearIndex?: number;
  readonly winterisedDay?: number;
  readonly yearIndex: number;
  readonly day: number;
}): WinterisationStatus {
  const winterised =
    input.winterisedYearIndex === input.yearIndex &&
    (input.winterisedDay ?? 0) <= input.day;
  return {
    winterised,
    overdue: !winterised && input.day > WINTERISATION_DEADLINE_DAY,
    dueDay: WINTERISATION_DEADLINE_DAY,
  };
}

/** Structured burst pipe outcome exchanged between water rights callers. */
export interface BurstPipeOutcome {
  readonly failed: boolean;
  readonly repairCostCents: number;
  readonly burstUntilDay?: number;
}

// @lat: [[crop-operations#Crop operations#Agronomy charge settlement]]
/**
 * Burst-pipe/dead-pump consequence: an unwinterised system past the deadline
 * that meets a cold snap bursts and pays the spring repair bill instead of
 * planting. A failed outcome carries the absolute day irrigation stays out of
 * service so the Night tick can persist the break and the repair action can
 * settle from the same cost authority.
 */
export function burstPipeOutcome(input: {
  readonly winterised: boolean;
  readonly overdue: boolean;
  readonly coldSnap: boolean;
  readonly day?: number;
  readonly yearIndex?: number;
}): BurstPipeOutcome {
  if (input.winterised || !input.overdue || !input.coldSnap) {
    return { failed: false, repairCostCents: 0 };
  }
  const burstUntilDay =
    input.day === undefined || input.yearIndex === undefined
      ? undefined
      : absoluteDay(input.yearIndex, input.day) + BURST_REPAIR_WINDOW_DAYS;
  return {
    failed: true,
    repairCostCents: BURST_PIPE_REPAIR_COST_CENTS,
    ...(burstUntilDay === undefined ? {} : { burstUntilDay }),
  };
}

/** Sums burst outcomes from their own cost authority rather than a constant. */
export function totalBurstRepairCostCents(
  outcomes: readonly BurstPipeOutcome[],
): number {
  return outcomes.reduce(
    (total, outcome) => total + Math.max(0, outcome.repairCostCents),
    0,
  );
}

/** Persists a failed burst outcome as a disabled-until stamp on a field. */
export function applyBurstToField(
  field: PersistedFieldState,
  outcome: BurstPipeOutcome,
): PersistedFieldState {
  if (!outcome.failed || outcome.burstUntilDay === undefined) return field;
  return {
    ...field,
    burstUntilDay: outcome.burstUntilDay,
  };
}

/** True while a persisted burst still disables a field's irrigation. */
export function burstActive(
  field: PersistedFieldState,
  clock: SimClock,
): boolean {
  const until = field.burstUntilDay;
  return (
    typeof until === 'number' && absoluteDay(clock.yearIndex, clock.day) < until
  );
}

/**
 * Clears the persisted burst stamp and its posted-cost marker after a repair.
 * Purpose: a repaired field has no live burst and cannot be charged twice on a
 * second repair call. Owner: engine/water-rights.ts. Sync: only the repair tool
 * clears these fields; Night remains the sole stamp writer.
 */
export function clearBurstFromField(
  field: PersistedFieldState,
): PersistedFieldState {
  const { burstUntilDay: _cleared, burstCostPosted: _posted, ...rest } = field;
  void _cleared;
  void _posted;
  return rest;
}

/** Registered result code carried by the burst irrigation physical gate. */
export const PIPE_BURST_IRRIGATION_CODE = 'PIPE_BURST_ACTIVE' as const;

/** Structured physical gate for irrigation on a field with a live burst. */
export type PipeBurstIrrigationGate =
  | { readonly blocked: false }
  | {
      readonly blocked: true;
      readonly code: typeof PIPE_BURST_IRRIGATION_CODE;
      readonly data: {
        readonly fieldId: string;
        readonly burstUntilDay: number;
        readonly enablingTool: 'repair_burst_pipe';
      };
    };

/** Reports the repair-only block on a field whose burst stamp is still live. */
export function pipeBurstIrrigationGate(
  field: PersistedFieldState,
  clock: SimClock,
): PipeBurstIrrigationGate {
  return applyBurstFromField(field, clock);
}

/**
 * Single published burst-pipe gate for irrigation: feasibility and settlement read
 * it, only `repair_burst_pipe` clears the stamp, and Night is the sole stamp writer.
 */
export function applyBurstFromField(
  field: PersistedFieldState,
  clock: SimClock,
): PipeBurstIrrigationGate {
  if (!burstActive(field, clock)) return { blocked: false };
  return {
    blocked: true,
    code: PIPE_BURST_IRRIGATION_CODE,
    data: {
      fieldId: field.id,
      burstUntilDay: field.burstUntilDay ?? 0,
      enablingTool: 'repair_burst_pipe',
    },
  };
}

/**
 * True when a field carries an irrigation system that must be winterised: an
 * existing water right on record, a pivot whose uniformity state is tracked, or
 * a catalog parcel feature that provisions a pivot (`irrigation_pivot`). The
 * feature check keeps a freshly acquired pivot field serviceable before the
 * lazy water right is materialised. Dryland fields have nothing to burst.
 */
export function hasIrrigationSystem(input: {
  readonly water?: WaterState;
  readonly fieldId: string;
  readonly pivotUniformityPct?: number;
  readonly parcelFeatures?: readonly string[];
}): boolean {
  if (input.pivotUniformityPct !== undefined) return true;
  // Only a pivot parcel feature provisions an irrigation system to winterise.
  // A `home_yard` parcel carries the legacy farmstead well (a stock-water
  // right), not an irrigation system, so it stays a dryland field here.
  if (input.parcelFeatures?.includes('irrigation_pivot') === true) return true;
  return (
    (input.water?.rights ?? []).some(
      (right) => right.id === `WR-${input.fieldId}`,
    ) ||
    (input.water?.wells ?? []).some(
      (well) => well.id === `WELL-${input.fieldId}`,
    )
  );
}

/**
 * Applies a winterise_irrigation completion: stamps the field winterised for the
 * crop year so the Night burst check stands down. It never charges; the work-order
 * tool owns the cost posting.
 */
export function applyWinteriseCompletion(
  state: FarmState,
  order: WorkOrderState,
  completedClock: SimClock,
): FarmState {
  if (order.operation !== 'winterise_irrigation') {
    throw new TypeError(
      `winterise completion requires a winterise_irrigation order, got ${order.operation}`,
    );
  }
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const fields = [...state.fields];
  // Bind the field stamp to the owned pivot when one backs the winterisation:
  // the order's bound machine wins, else the pivot installed on that field.
  const pivot =
    state.machinery?.machines.find(
      (machine) =>
        machine.equipmentId === 'irrigation_pivot' &&
        machine.machineId === order.machineId,
    ) ??
    state.machinery?.machines.find(
      (machine) =>
        machine.equipmentId === 'irrigation_pivot' &&
        machine.installedFieldId === field.id,
    );
  fields[fieldIndex] = {
    ...field,
    winterisedYearIndex: completedClock.yearIndex,
    winterisedDay: completedClock.day,
    ...(pivot === undefined ? {} : { winterisedMachineId: pivot.machineId }),
  };
  return { ...state, fields };
}

/**
 * Single frost-hardiness authority (°C) re-exported from engine/frost-hardiness.ts,
 * which holds the literal; extend that table instead of adding a per-crop switch.
 */
export {
  DEFAULT_FROST_HARDINESS_C,
  FROST_CROP_HARDINESS_C,
  frostHardinessForCrop,
  isFrostTenderCrop,
};

/** True when the crop's hardiness entry is a provisional estimate. */
export function frostHardinessIsProvisional(cropId: string): boolean {
  return FROST_HARDINESS_PROVISIONAL_CROP_IDS.includes(cropId);
}

// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Frost, cooler, and lot settlement]]
/**
 * Crop ids whose hardiness entry above is a provisional estimate pending a
 * sourced variety trial, not a calibrated catalog value. Purpose: lets frost
 * callers disclose the estimate instead of presenting it as measured.
 * Owner: engine/water-rights.ts. Sync: every id here must have an entry in
 * `FROST_CROP_HARDINESS_C`; removing an id means a trial calibrated it.
 */
export const FROST_HARDINESS_PROVISIONAL_CROP_IDS: readonly string[] = [
  'cut_flowers',
  'sunflower_flowers',
  'apple',
  'grape',
  'peach',
  'cherry',
  'strawberry',
];

/**
 * Crops with a published hardiness entry, i.e. the key set of
 * `FROST_CROP_HARDINESS_C`. Purpose: the planting, protection and harvest
 * frost gates all share this one membership test, so no gate keeps a private
 * crop list. Owner: engine/water-rights.ts. Sync: derived from the table;
 * never append an id here by hand.
 */
export const FROST_TENDER_CROPS: readonly string[] = Object.keys(
  FROST_CROP_HARDINESS_C,
);

/**
 * Seedling hardiness gating planting-time frost for early spring grains; a
 * compatibility alias of `FROST_CROP_HARDINESS_C`, never forked from it.
 */
export const PLANTING_FROST_HARDINESS_C: Readonly<Record<string, number>> =
  FROST_CROP_HARDINESS_C;

/** Structured frost planting gate exchanged between water rights callers. */
export interface FrostPlantingGate {
  readonly gated: boolean;
  readonly requiresOverride: boolean;
  readonly failedStandRisk: number;
  readonly warnings: readonly string[];
}

/**
 * Forecast-aware planting frost gate for tender crops. Planting into forecast
 * frost requires an explicit override and risks a failed stand; a
 * frost-protection pass has bounded cost and bounded benefit (see
 * frostProtectionOutcome).
 */
export function frostPlantingGate(input: {
  readonly cropId: string;
  readonly forecastMinC?: number;
  readonly override?: boolean;
  readonly protectedBufferC?: number;
  readonly hardinessC?: number;
}): FrostPlantingGate {
  if (!FROST_TENDER_CROPS.includes(input.cropId)) {
    return {
      gated: false,
      requiresOverride: false,
      failedStandRisk: 0,
      warnings: [],
    };
  }
  const forecast = input.forecastMinC ?? 5;
  if (!Number.isFinite(forecast)) {
    throw new RangeError('forecast minimum temperature must be finite');
  }
  const effectiveForecast = forecast + Math.max(0, input.protectedBufferC ?? 0);
  // Tender seedlings fail near +2 °C; early spring grains tolerate roughly
  // −5 °C, so the gate threshold comes from the published planting table.
  const thresholdC =
    input.hardinessC ??
    PLANTING_FROST_HARDINESS_C[input.cropId] ??
    DEFAULT_FROST_HARDINESS_C;
  if (effectiveForecast > thresholdC) {
    return {
      gated: false,
      requiresOverride: false,
      failedStandRisk: 0,
      warnings: [],
    };
  }
  const severe = effectiveForecast <= 0;
  const failedStandRisk = severe ? 0.65 : 0.3;
  if (input.override === true) {
    return {
      gated: true,
      requiresOverride: false,
      failedStandRisk,
      warnings: ['frost_override:planted_into_forecast_frost_stand_at_risk'],
    };
  }
  return {
    gated: true,
    requiresOverride: true,
    failedStandRisk,
    warnings: [
      severe
        ? 'frost_gate:freeze_forecast_requires_explicit_override'
        : 'frost_gate:frost_forecast_requires_explicit_override',
    ],
  };
}

// @lat: [[land-water#Land, leases, and water#Water operations]]
/**
 * Single billing authority for one frost-protection night (fan/fuel/labour).
 * Purpose: the arming tool and this advisory outcome must read one price.
 * Owner: engine/water-rights.ts; engine/water-operations.ts re-exports it.
 * Sync: keep the published cents identical at arm time and in readouts.
 */
export const FROST_PROTECTION_COST_CENTS = 18_000;

/**
 * Eligibility for a paid frost-protection night.
 * Purpose: only a tender standing crop facing forecast frost may buy a guard;
 * a bare or hardy field has nothing worth protecting. Owner:
 * engine/water-rights.ts. Sync: reads the published tender-crop list and
 * hardiness table; callers cannot supply their own crop or threshold.
 */
export type FrostProtectionEligibility =
  | { readonly eligible: true; readonly thresholdC: number }
  | {
      readonly eligible: false;
      readonly code: 'CROP_NOT_FROST_TENDER' | 'NO_FORECAST_FROST';
      readonly thresholdC?: number;
    };

// @lat: [[catalog-domains#Catalog domains#Water, sensors, and contracts]]
/**
 * Published frost buffer above a tender crop's hardiness at which protection
 * is worth paying for. Purpose: keep the arming gate and advice on one number.
 * Owner: engine/water-rights.ts. Sync: the night settlement uses the same
 * tender-crop list; this buffer only decides whether an arm may be bought.
 */
export const FROST_PROTECTION_FORECAST_BUFFER_C = 3;

/** Resolves one frost-arm request against the crop and forecast. */
export function frostProtectionEligibility(input: {
  readonly cropId?: string;
  readonly forecastMinC?: number;
}): FrostProtectionEligibility {
  const cropId = input.cropId;
  if (cropId === undefined || !isFrostTenderCrop(cropId)) {
    return { eligible: false, code: 'CROP_NOT_FROST_TENDER' };
  }
  const thresholdC = frostHardinessForCrop(cropId);
  const forecast = input.forecastMinC;
  if (forecast === undefined || !Number.isFinite(forecast)) {
    return { eligible: false, code: 'NO_FORECAST_FROST', thresholdC };
  }
  return forecast <= thresholdC + FROST_PROTECTION_FORECAST_BUFFER_C
    ? { eligible: true, thresholdC }
    : { eligible: false, code: 'NO_FORECAST_FROST', thresholdC };
}

/** Bounded frost-protection action: bounded cost, bounded benefit. */
export function frostProtectionOutcome(input: {
  readonly forecastMinC: number;
  readonly protectedCrop: boolean;
}): { readonly survivalFactor: number; readonly costCents: number } {
  if (!Number.isFinite(input.forecastMinC)) {
    throw new RangeError('forecast minimum temperature must be finite');
  }
  if (!input.protectedCrop) return { survivalFactor: 1, costCents: 0 };
  const lift = input.forecastMinC <= 0 ? 0.35 : 0.2;
  return {
    survivalFactor: Math.min(1, 0.5 + lift),
    costCents: FROST_PROTECTION_COST_CENTS,
  };
}

/** Structured field water setback check exchanged between water rights callers. */
export interface FieldWaterSetbackCheck {
  readonly breach: boolean;
  readonly efficacyFactor: number;
  readonly warnings: readonly string[];
}

/**
 * Setback/runoff routing for irrigation/manure water: over-irrigating near
 * the wellhead exclusion or onto ground inside the stream setback leaches
 * toward drinking water and the ditch. Repeated breaches escalate through the
 * compliance/neighbour-complaint path (see apply_manure wiring).
 */
export function fieldWaterSetbackCheck(input: {
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
  readonly mm: number;
}): FieldWaterSetbackCheck {
  if (!Number.isFinite(input.mm) || input.mm < 0) {
    throw new RangeError('irrigation depth must be finite and non-negative');
  }
  const warnings: string[] = [];
  let breach = false;
  if (
    input.distanceToWellM !== undefined &&
    input.distanceToWellM < 30 &&
    input.mm > 15
  ) {
    breach = true;
    warnings.push('setback_breach:irrigation_inside_wellhead_exclusion');
  }
  if (
    input.distanceToWaterM !== undefined &&
    input.distanceToWaterM < 10 &&
    input.mm > 20
  ) {
    breach = true;
    warnings.push('runoff_routing:irrigation_water_to_ditch');
  }
  if (
    input.distanceToHouseM !== undefined &&
    input.distanceToHouseM < 15 &&
    input.mm > 25
  ) {
    breach = true;
    warnings.push('setback_breach:irrigation_near_houses');
  }
  return { breach, efficacyFactor: breach ? 0.7 : 1, warnings };
}

export const MAX_FIELD_SETBACK_M = 1_000;

export function boundedFieldSetback(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError('setback distance must be finite');
  }
  return Math.max(0, Math.min(MAX_FIELD_SETBACK_M, value));
}

export function fieldSetbackDistancesFromFeatures(
  features: readonly string[] | undefined,
): {
  readonly distanceToWaterM: number;
  readonly distanceToWellM: number;
  readonly distanceToHouseM: number;
} {
  const list = features ?? [];
  return {
    distanceToWaterM: list.includes('flood_risk') ? 8 : 60,
    distanceToWellM: list.includes('home_yard') ? 45 : 60,
    // Must clear the 90 m calibrated manure house setback; a home-yard field
    // sits exactly at that minimum and other parcels further out.
    distanceToHouseM: list.includes('home_yard') ? 90 : 120,
  };
}

export function withFieldSetbacks(
  field: FieldState,
  distances: {
    readonly distanceToWaterM: number;
    readonly distanceToWellM: number;
    readonly distanceToHouseM: number;
  },
): FieldState {
  return {
    ...field,
    distanceToWaterM: boundedFieldSetback(distances.distanceToWaterM),
    distanceToWellM: boundedFieldSetback(distances.distanceToWellM),
    distanceToHouseM: boundedFieldSetback(distances.distanceToHouseM),
  };
}

export const WATER_RIGHT_EXPIRED_CODE = 'WATER_RIGHT_EXPIRED' as const;
export const NO_WATER_RIGHT_CODE = 'NO_WATER_RIGHT' as const;

// @lat: [[land-water#Land, leases, and water#Farm utilities#Irrigation sensing and water delivery]]
/**
 * Complete caller-controlled water input surface: every agent-supplied value is
 * refused, repriced or advisory, and engine constants are never caller-settable.
 */
export const WATER_CALLER_INPUT_HANDLING = {
  moisture_reading_mm: 'advisory',
  vri_zone_factor: 'refused_outside_bounds',
  water_right_permit: 'refused_without_permit',
  applied_depth_mm: 'repriced_and_clamped',
  asserted_grade: 'refused',
  asserted_price: 'refused',
  pivot_uniformity: 'refused',
  growth_stage: 'refused',
} as const;

export type WaterCallerInputName = keyof typeof WATER_CALLER_INPUT_HANDLING;

type WaterCallerInputResolution = {
  readonly handling: (typeof WATER_CALLER_INPUT_HANDLING)[WaterCallerInputName];
  readonly accepted: boolean;
  readonly reason: string;
};

/**
 * Resolves one caller-supplied water input against the persisted authority.
 * Purpose: the systematic override-resistance proof — honest inputs proceed
 * at published cost while forged moisture/right/grade/price values are
 * refused or repriced, never settled. Pure; settlement keeps reading
 * persisted water via settleVariableIrrigation and the gate codes.
 */
export function resolveWaterCallerInput(input: {
  readonly name: WaterCallerInputName;
  readonly vriFactor?: number;
  readonly knownZone?: boolean;
}): WaterCallerInputResolution {
  return match<WaterCallerInputName, WaterCallerInputResolution>(input.name)
    .with('moisture_reading_mm', () => ({
      handling: 'advisory',
      accepted: true,
      reason:
        'caller moisture only informs sensorIrrigationAdvice; settlement reads persisted soil water',
    }))
    .with('vri_zone_factor', () => {
      const factor = input.vriFactor ?? Number.NaN;
      const ok =
        Number.isFinite(factor) &&
        factor >= 0.5 &&
        factor <= 1.5 &&
        input.knownZone === true;
      return {
        handling: 'refused_outside_bounds',
        accepted: ok,
        reason: ok
          ? 'factor within 0.5..1.5 on a known zone settles per zone'
          : 'factor outside 0.5..1.5 or on an unknown zone is refused by setVariableIrrigation',
      };
    })
    .with('water_right_permit', () => ({
      handling: 'refused_without_permit',
      accepted: false,
      reason: `no held right refuses with ${NO_WATER_RIGHT_CODE}; an expired right refuses with ${WATER_RIGHT_EXPIRED_CODE}`,
    }))
    .with('applied_depth_mm', () => ({
      handling: 'repriced_and_clamped',
      accepted: true,
      reason:
        'applied depth must be finite and positive; energy and permit use are metered, never caller-priced',
    }))
    .with('asserted_grade', 'asserted_price', () => ({
      handling: 'refused',
      accepted: false,
      reason:
        'grade and price settle from persisted lot state and published bids; caller assertions are ignored',
    }))
    .with('pivot_uniformity', () => ({
      handling: 'refused',
      accepted: false,
      reason:
        'settlement reads persisted field.pivotUniformityPct; a caller reading is echoed and only fills an absent persisted value',
    }))
    .with('growth_stage', () => ({
      handling: 'refused',
      accepted: false,
      reason:
        'settlement reads persisted field.cropStand.stage; a caller stage is echoed and only fills an absent persisted stage',
    }))
    .exhaustive();
}

/** Caller keys that assert irrigation truth, mapped to their resolver name. */
export const WATER_CALLER_INPUT_ALIASES: Readonly<
  Record<string, WaterCallerInputName>
> = {
  moisture_reading_mm: 'moisture_reading_mm',
  moistureMm: 'moisture_reading_mm',
  asserted_grade: 'asserted_grade',
  grade: 'asserted_grade',
  asserted_price: 'asserted_price',
  price: 'asserted_price',
  water_right_permit: 'water_right_permit',
  permitId: 'water_right_permit',
  vri_zone_factor: 'vri_zone_factor',
  zoneFactor: 'vri_zone_factor',
  applied_depth_mm: 'applied_depth_mm',
  pivot_uniformity: 'pivot_uniformity',
  uniformityPct: 'pivot_uniformity',
  uniformity_pct: 'pivot_uniformity',
  growth_stage: 'growth_stage',
  growthStage: 'growth_stage',
};

// @lat: [[crop-operations#Crop operations#Operation handlers]]
/**
 * Resolves every caller-supplied irrigation key through the shared resolver.
 * Purpose: the override-resistance proof reaches the live settlement — forged
 * keys are echoed in `ignoredArgs` while depth, grade, price and rights come
 * only from persisted state and published constants.
 */
export function resolveIrrigationCallerInputs(
  input: Readonly<Record<string, unknown>>,
): {
  readonly ignoredArgs: readonly string[];
  readonly resolutions: readonly {
    readonly key: string;
    readonly handling: ReturnType<typeof resolveWaterCallerInput>['handling'];
    readonly accepted: boolean;
    readonly reason: string;
  }[];
} {
  const resolutions = Object.entries(WATER_CALLER_INPUT_ALIASES)
    .filter(([key]) => input[key] !== undefined)
    .map(([key, name]) => ({ key, ...resolveWaterCallerInput({ name }) }));
  return { ignoredArgs: resolutions.map((entry) => entry.key), resolutions };
}

/** Which authority supplied a settled irrigation input. */
export type IrrigationAuthoritySource =
  | 'persisted'
  | 'caller_fallback'
  | 'default';

/**
 * Resolves one irrigation input against persisted field authority.
 * Purpose: a caller-supplied reading may fill a gap but never override a
 * persisted value; the returned source records which authority settled it.
 * Sync: settlement feeds the resolved value to the existing math authorities
 * (irrigationStageWeight, pivotUniformityFactor, walkPivotInspection).
 */
export function resolveIrrigationAuthority<T>(
  persisted: T | undefined,
  caller: T | undefined,
): {
  readonly value: T | undefined;
  readonly source: IrrigationAuthoritySource;
} {
  if (persisted !== undefined) return { value: persisted, source: 'persisted' };
  if (caller !== undefined) return { value: caller, source: 'caller_fallback' };
  return { value: undefined, source: 'default' };
}

function failIrrigationOrder(
  state: FarmState,
  order: WorkOrderState,
  reason: string,
): FarmState {
  const workOrders = state.workOrders.map((candidate) => {
    if (candidate.id !== order.id) return candidate;
    if (candidate.status === 'complete') {
      return candidate.settlementFailedReason === reason
        ? candidate
        : { ...candidate, settlementFailedReason: reason };
    }
    if (candidate.status === 'cancelled' || candidate.status === 'failed') {
      return candidate;
    }
    return failWorkOrder(candidate, reason);
  });
  return workOrders.every(
    (candidate, index) => candidate === state.workOrders[index],
  )
    ? state
    : { ...state, workOrders };
}

/**
 * Applies an irrigation completion: enforce the permit and well, add only the
 * water that can actually be pumped, and post the electricity expense.
 */
export function applyIrrigateCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'irrigate_field' }
  >,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  // Replay guard: an already-settled order is an idempotent no-op, so a
  // duplicate completion cannot append a second IRR event or electricity debit.
  if (
    (state.water?.irrigationEvents ?? []).some(
      (event) => event.id === `IRR-${order.id}`,
    )
  ) {
    return state;
  }
  // Paired pump/well gate: a pump that fails after the order was dispatched
  // must fail the settlement instead of booking water and energy. The order is
  // refused with the shared gate code and a repair path, leaving soil water
  // and the ledger untouched (a matching Night notice is the exposure log).
  const pumpGate = pumpDependentOrdersGate(state, field.id);
  if (pumpGate.blocked) {
    const notice: NoticeState = {
      id: uniqueNoticeId(
        `NOTICE-${PUMP_DEPENDENT_ORDER_BLOCKED_CODE}-${order.id}`,
        state.notices,
      ),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: PUMP_DEPENDENT_ORDER_BLOCKED_CODE,
      message:
        `Irrigation ${order.id} on ${field.id} blocked: failed pump ` +
        `${pumpGate.failedPumpAssetIds.join(', ') || 'none'} / failed well ` +
        `${pumpGate.failedWellAssetIds.join(', ') || 'none'}; use ${pumpGate.enablingTool}`,
      enablingTool: pumpGate.enablingTool,
    };
    return failIrrigationOrder(
      state.notices.some((entry) => entry.id === notice.id)
        ? state
        : { ...state, notices: [...state.notices, notice] },
      order,
      PUMP_DEPENDENT_ORDER_BLOCKED_CODE,
    );
  }
  const callerInputs = resolveIrrigationCallerInputs(
    effectData as Readonly<Record<string, unknown>>,
  );
  // Physical gate: a burst system cannot take water until repaired, via the single
  // shared burst-pipe gate. No permit usage, soil water or energy is booked.
  const burstGate = pipeBurstIrrigationGate(field, completedClock);
  if (burstGate.blocked) {
    const notice: NoticeState = {
      id: uniqueNoticeId(`NOTICE-PIPE-BURST-GATE-${order.id}`, state.notices),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: burstGate.code,
      message:
        `Irrigation ${order.id} blocked on ${field.id}: burst pipe active ` +
        `until day ${burstGate.data.burstUntilDay}; call repair_burst_pipe`,
      enablingTool: 'repair_burst_pipe',
    };
    return state.notices.some((entry) => entry.id === notice.id)
      ? state
      : { ...state, notices: [...state.notices, notice] };
  }
  const resolved = ensureFieldWater(
    state.water,
    field,
    completedClock.yearIndex,
    undefined,
    completedClock.day,
  );
  if (resolved === undefined) {
    const heldRight = (state.water?.rights ?? []).find(
      (candidate) => candidate.id === permitId(field.id),
    );
    const expired =
      heldRight?.expiresYearIndex !== undefined &&
      heldRight.expiresYearIndex <= completedClock.yearIndex;
    const code = expired ? WATER_RIGHT_EXPIRED_CODE : NO_WATER_RIGHT_CODE;
    const notice: NoticeState = {
      id: uniqueNoticeId(`NOTICE-${code}-${order.id}`, state.notices),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code,
      message:
        `Irrigation ${order.id} on ${field.id} blocked: ` +
        `${expired ? 'water right expired' : 'no water right'}; ` +
        'acquire or renew a right with buy_water_right',
      enablingTool: 'buy_water_right',
    };
    return failIrrigationOrder(
      state.notices.some((entry) => entry.id === notice.id)
        ? state
        : { ...state, notices: [...state.notices, notice] },
      order,
      code,
    );
  }
  const { right, well } = resolved;
  // Soil gates are re-checked against the completion state: rain between order
  // admission and completion can saturate the root zone or push a bare field
  // below wilting point, and a pass that cannot be retained must fail instead
  // of charging the permit and the electricity meter.
  if (field.soil.waterMm >= field.soil.fieldCapacityMm - 1e-9) {
    const notice: NoticeState = {
      id: uniqueNoticeId(`NOTICE-SOIL-SATURATED-${order.id}`, state.notices),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'SOIL_SATURATED',
      message:
        `Irrigation ${order.id} on ${field.id} blocked: soil is already at ` +
        'field capacity; wait for ET or drainage before watering again',
      enablingTool: 'advance_one_day',
    };
    return failIrrigationOrder(
      state.notices.some((entry) => entry.id === notice.id)
        ? state
        : { ...state, notices: [...state.notices, notice] },
      order,
      'SOIL_SATURATED',
    );
  }
  if (
    field.soil.wiltingPointMm !== undefined &&
    field.soil.waterMm < field.soil.wiltingPointMm &&
    field.cropStand === undefined
  ) {
    const notice: NoticeState = {
      id: uniqueNoticeId(
        `NOTICE-BELOW-WILTING-POINT-${order.id}`,
        state.notices,
      ),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'BELOW_WILTING_POINT',
      message:
        `Irrigation ${order.id} on ${field.id} blocked: the bare field is ` +
        'below wilting point with no standing crop to water',
      enablingTool: 'plant_field',
    };
    return failIrrigationOrder(
      state.notices.some((entry) => entry.id === notice.id)
        ? state
        : { ...state, notices: [...state.notices, notice] },
      order,
      'BELOW_WILTING_POINT',
    );
  }
  // Defence in depth: the right's permitted acres are also enforced at the
  // write, so a legacy state with a narrower right cannot settle past it.
  if (order.acres > right.acres + 1e-9) {
    const notice: NoticeState = {
      id: uniqueNoticeId(
        `NOTICE-WATER-RIGHT-ACREAGE-EXCEEDED-${order.id}`,
        state.notices,
      ),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'WATER_RIGHT_ACREAGE_EXCEEDED',
      message:
        `Irrigation ${order.id} on ${field.id} blocked: the right covers ` +
        `${right.acres} acres but the order spans ${order.acres}`,
      enablingTool: 'buy_water_right',
    };
    return failIrrigationOrder(
      state.notices.some((entry) => entry.id === notice.id)
        ? state
        : { ...state, notices: [...state.notices, notice] },
      order,
      'WATER_RIGHT_ACREAGE_EXCEEDED',
    );
  }
  const droughtSeverity = droughtSeverityForState(state);
  const remainingRightMl = remainingMlForRight(right, droughtSeverity);
  const remainingRightMm =
    (remainingRightMl * LITRES_PER_ML) / (order.acres * LITRES_PER_ACRE_MM);
  const remainingCapacityMm =
    wellCapacityMm(
      well,
      order.acres,
      droughtSeverity,
      right.sourceType,
      right.sourceId,
    ) -
    pumpedTodayLitres(
      resolved.water,
      field.id,
      completedClock.yearIndex,
      completedClock.day,
    ) /
      (order.acres * LITRES_PER_ACRE_MM);
  const appliedMm = Math.max(
    0,
    Math.min(effectData.mm, remainingRightMm, remainingCapacityMm),
  );
  // A capacity clamp (for example a transient drought cut) must be disclosed,
  // not silently applied: the requested depth and the deliverable depth differ.
  const capacityClampNotice: NoticeState | null =
    effectData.mm > remainingCapacityMm + 1e-9
      ? {
          id: uniqueNoticeId(
            `NOTICE-IRRIGATION-CAPACITY-CLAMPED-${order.id}`,
            state.notices,
          ),
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'IRRIGATION_CAPACITY_CLAMPED',
          message:
            `Irrigation ${order.id} on ${field.id} requested ${effectData.mm.toFixed(2)} mm ` +
            `but only ${Math.max(0, remainingCapacityMm).toFixed(2)} mm was deliverable; ` +
            `applied ${appliedMm.toFixed(2)} mm`,
          enablingTool: 'irrigate_field',
        }
      : null;
  const withCapacityNotice = (next: FarmState): FarmState =>
    capacityClampNotice === null ||
    next.notices.some((entry) => entry.id === capacityClampNotice.id)
      ? next
      : { ...next, notices: [...next.notices, capacityClampNotice] };
  // Over-allocation is free will but inspectable: requesting more than the
  // remaining annual allocation records an irrigation_allocation violation
  // for the inspection lottery (manure-window precedent), even when the
  // pass is clamped to what the permit allows (including zero).
  const overAllocation = effectData.mm > remainingRightMm + 1e-9;
  const flagAllocation = (next: FarmState): FarmState =>
    overAllocation
      ? recordViolation(next, {
          kind: 'irrigation_allocation',
          fieldId: order.fieldId,
        })
      : next;
  if (appliedMm <= 1e-9) return withCapacityNotice(flagAllocation(state));
  // Pivot uniformity and setback shape how the metered depth lands in the
  // root zone, but physical delivery is bounded by the metered appliedMm:
  // stage weight is an advisory value weight (never a depth bonus) and a VRI
  // map can only redistribute the pumped water, never mint more than the
  // right and well delivered. Persisted field state wins; caller readings
  // only fill a gap.
  const stageAuthority = resolveIrrigationAuthority(
    field.cropStand?.stage,
    effectData.growthStage,
  );
  const uniformityAuthority = resolveIrrigationAuthority(
    field.pivotUniformityPct,
    effectData.uniformityPct,
  );
  const uniformityPct = uniformityAuthority.value;
  const { factor: uniformityFactor } = pivotUniformityFactor(uniformityPct);
  // Half-circle under-watering outcome: clogged nozzles miss part of the
  // circle, so the field-average quality drops unevenly — the watered arc
  // keeps full value while the missed arc carries the loss. The notice record
  // carries the missed share while the soil-water channel carries the effect.
  const pivotOutcome = walkPivotInspection(uniformityPct);
  const setback = fieldWaterSetbackCheck({
    ...(field.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: field.distanceToWaterM }),
    ...(field.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: field.distanceToWellM }),
    ...(field.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: field.distanceToHouseM }),
    mm: appliedMm,
  });
  const deliveryFactor = uniformityFactor * setback.efficacyFactor;
  const settlement = settleVariableIrrigation(field, appliedMm);
  let effectiveMm: number;
  let zoneDeliveryScale = 1;
  if (settlement.length > 0) {
    const normalized = normalizedIrrigationEffectiveMm(
      settlement,
      appliedMm,
      deliveryFactor,
    );
    effectiveMm = normalized.effectiveMm;
    zoneDeliveryScale = normalized.zoneDeliveryScale;
  } else {
    effectiveMm = Math.min(
      appliedMm,
      appliedMm * deliveryFactor * variableIrrigationFactor(field),
    );
  }
  const retainedMm = Math.max(
    0,
    Math.min(field.soil.fieldCapacityMm, field.soil.waterMm + effectiveMm) -
      field.soil.waterMm,
  );
  const wastedWaterMm = Math.max(0, effectiveMm - retainedMm);
  // Integer-litre precision at the event boundary: 1 ML = 1e6 L, so rounding
  // to six decimals makes metered volume and usedMl exact whole litres.
  const roundLitresMl = (value: number): number =>
    Math.round(value * LITRES_PER_ML) / LITRES_PER_ML;
  const volumeMl = roundLitresMl(
    irrigationVolumeLitres(appliedMm, order.acres) / LITRES_PER_ML,
  );
  const energyKwh = irrigationEnergyKwh({
    mm: appliedMm,
    acres: order.acres,
    well,
    droughtSeverity,
  });
  // The purchased right carries the catalog tariff; the source-type literals
  // stay only as the legacy fallback for rights written before that seam.
  const tariffCentsPerKwh =
    right.energyCostCentsPerKwh ??
    (right.sourceType === 'surface'
      ? 11
      : right.sourceType === 'reclaimed'
        ? 10
        : DEFAULT_ELECTRICITY_CENTS_PER_KWH);
  const costCents = irrigationEnergyCostCents({
    mm: appliedMm,
    acres: order.acres,
    well,
    electricityCentsPerKwh: tariffCentsPerKwh,
    droughtSeverity,
  });
  const rights = (resolved.water.rights ?? []).map((candidate) =>
    candidate.id === right.id
      ? {
          ...candidate,
          usedMl: Math.min(
            candidate.annualLimitMl,
            roundLitresMl(candidate.usedMl + volumeMl),
          ),
        }
      : candidate,
  );
  const event: IrrigationEventState = {
    id: `IRR-${order.id}`,
    fieldId: field.id,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    volumeMl,
    energyKwh,
    costCents,
    ...(wastedWaterMm > 1e-9 ? { wastedWaterMm } : {}),
  };
  const water: WaterState = {
    ...resolved.water,
    rights,
    wells: (resolved.water.wells ?? []).map((candidate) =>
      candidate.id === well.id
        ? {
            ...candidate,
            condition: Math.max(
              0,
              (candidate.condition ?? 100) - volumeMl * WELL_WEAR_PCT_PER_ML,
            ),
          }
        : candidate,
    ),
    irrigationEvents: [...(resolved.water.irrigationEvents ?? []), event].slice(
      -MAX_IRRIGATION_EVENTS,
    ),
    lastIrrigationYearIndex: completedClock.yearIndex,
    lastIrrigationDay: completedClock.day,
  };
  const targetWater = Math.min(
    field.soil.fieldCapacityMm,
    field.soil.waterMm + effectiveMm,
  );
  const zoneSettlement = settlement.map((zone) => {
    const zoneEffectiveMm =
      Math.round(zone.effectiveMm * deliveryFactor * zoneDeliveryScale * 1000) /
      1000;
    return {
      ...zone,
      effectiveMm: zoneEffectiveMm,
      soilWaterMm: Math.min(
        field.soil.fieldCapacityMm,
        (field.zoneSoils?.[zone.zoneId]?.waterMm ??
          zone.soilWaterMm ??
          field.soil.waterMm) + zoneEffectiveMm,
      ),
    };
  });
  const settledField =
    zoneSettlement.length > 0
      ? withIrrigationSettlement(field, zoneSettlement)
      : field;
  // A pass recharges the zone's own soil water (the single per-zone water
  // truth); the zone row no longer carries a shadow copy (F-04).
  const zoneSoils =
    zoneSettlement.length > 0 && field.zoneSoils !== undefined
      ? Object.fromEntries(
          Object.entries(field.zoneSoils).map(([zoneId, zoneSoil]) => {
            const matched = zoneSettlement.find(
              (entry) => entry.zoneId === zoneId,
            );
            return [
              zoneId,
              matched?.soilWaterMm === undefined
                ? zoneSoil
                : { ...zoneSoil, waterMm: matched.soilWaterMm },
            ];
          }),
        )
      : field.zoneSoils;
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...settledField,
    ...(zoneSoils === field.zoneSoils ? {} : { zoneSoils }),
    ...(field.pivotUniformityPct === undefined
      ? {}
      : {
          pivotUniformityPct: Math.max(
            PIVOT_UNIFORMITY_FLOOR_PCT,
            field.pivotUniformityPct - PIVOT_UNIFORMITY_WEAR_PER_PASS,
          ),
        }),
    soil: { ...field.soil, waterMm: targetWater },
  };
  // Clogged passes write their uneven outcome where field status can see it.
  const pivotNotice =
    pivotOutcome.underWateredShare > 0
      ? {
          id: uniqueNoticeId(
            `NOTICE-PIVOT-UNIFORMITY-${order.id}`,
            state.notices,
          ),
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'PIVOT_UNIFORMITY',
          message:
            `Half-circle under-watering on ${field.id}: ` +
            `${Math.round(pivotOutcome.underWateredShare * 100)}% of the circle missed ` +
            `(uniformity ${uniformityPct ?? 'unmetered'}%, source ${uniformityAuthority.source}); ` +
            'walk the pivot and clean/replace nozzles',
          enablingTool: 'manage_water_ops action:pivot',
        }
      : null;
  const overApplicationNotice =
    wastedWaterMm > 1e-9
      ? {
          id: uniqueNoticeId(
            `NOTICE-IRRIGATION-OVERAPPLICATION-${order.id}`,
            state.notices,
          ),
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'IRRIGATION_OVERAPPLICATION',
          message:
            `Irrigation ${order.id} on ${field.id} could not retain ` +
            `${wastedWaterMm.toFixed(2)} mm against field capacity; ` +
            'the pumped volume is charged to the water right and electricity',
          enablingTool: 'irrigate_field',
        }
      : null;
  const deliveryShortfallNotice =
    effectiveMm < appliedMm - 1e-9 && pivotOutcome.underWateredShare === 0
      ? {
          id: uniqueNoticeId(
            `NOTICE-IRRIGATION-DELIVERY-REDUCED-${order.id}`,
            state.notices,
          ),
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'IRRIGATION_DELIVERY_REDUCED',
          message:
            `Irrigation ${order.id} on ${field.id} metered ` +
            `${appliedMm.toFixed(2)} mm but only ` +
            `${effectiveMm.toFixed(2)} mm reached the root zone ` +
            '(VRI/setback delivery efficiency); the pumped volume stays charged',
          enablingTool: 'set_variable_irrigation',
        }
      : null;
  const callerInputNotice =
    callerInputs.ignoredArgs.length > 0
      ? {
          id: uniqueNoticeId(
            `NOTICE-WATER-CALLER-INPUT-${order.id}`,
            state.notices,
          ),
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'WATER_CALLER_INPUT_IGNORED',
          ignoredArgs: callerInputs.ignoredArgs,
          message:
            `Irrigation ${order.id} ignored caller keys ` +
            `${callerInputs.ignoredArgs.join(', ')}; ` +
            `${callerInputs.resolutions
              .map((entry) => `${entry.key}: ${entry.reason}`)
              .join(' | ')}. Delivery reads persisted soil water and rights. ` +
            `Authority: pivot uniformity ${uniformityAuthority.source}, ` +
            `growth stage ${stageAuthority.source}.`,
          enablingTool: 'irrigate_field',
        }
      : null;
  const newNotices = [
    pivotNotice,
    overApplicationNotice,
    deliveryShortfallNotice,
    callerInputNotice,
  ].filter((notice): notice is NoticeState => notice !== null);
  const withNotice =
    newNotices.length === 0
      ? { ...state, fields, water }
      : {
          ...state,
          fields,
          water,
          notices: [
            ...state.notices,
            ...newNotices.filter(
              (notice) =>
                !state.notices.some((existing) => existing.id === notice.id),
            ),
          ],
        };
  // Setback/runoff escalation: a third breach on the same field in one crop
  // year records a violation (once per field/year), so the documented repeat
  // escalation reaches the regulator seam instead of staying an efficacy-only
  // warning. A first or second breach stays advisory.
  const setbackMarkerPrefix = `setback_breach:${order.fieldId}:${completedClock.yearIndex}:`;
  const setbackViolationKey = `setback_violation:${order.fieldId}:${completedClock.yearIndex}`;
  const flagSetback = (next: FarmState): FarmState => {
    if (!setback.breach) return next;
    const applications = next.programsState?.applications ?? [];
    const marker = `${setbackMarkerPrefix}${order.id}`;
    const breaches = new Set(
      applications.filter((entry) =>
        entry.startsWith(setbackMarkerPrefix),
      ),
    );
    const firstForOrder = !breaches.has(marker);
    if (firstForOrder) breaches.add(marker);
    const applicationsNext = firstForOrder
      ? [...applications, marker]
      : applications;
    const withMarker = firstForOrder
      ? {
          ...next,
          programsState: {
            applications: applicationsNext,
            funds: next.programsState?.funds ?? {},
          },
        }
      : next;
    if (
      breaches.size < 3 ||
      applications.includes(setbackViolationKey)
    ) {
      return withMarker;
    }
    const recorded = recordViolation(withMarker, {
      kind: 'irrigation_allocation',
      fieldId: order.fieldId,
      reason: 'third water-setback breach in one crop year',
    });
    return {
      ...recorded,
      programsState: {
        applications: [...applicationsNext, setbackViolationKey],
        funds: recorded.programsState?.funds ?? {},
      },
    };
  };
  if (costCents <= 0) {
    return flagSetback(flagAllocation(withCapacityNotice(withNotice)));
  }
  const ledger = postLedgerEntry(
    state.ledger,
    completedClock,
    `Irrigate ${order.id}`,
    [
      { accountId: 'utilities', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return flagSetback(
    flagAllocation({
      ...withCapacityNotice(withNotice),
      ledger,
      finance: {
        ...withNotice.finance,
        cashCents: withNotice.finance.cashCents - costCents,
      },
    }),
  );
}

/** Absolute crop-year ordinal shared by water and agronomy frost checks. */
export function cropDayOrdinal(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/**
 * Canonical frost-guard predicate: an arm protects the crop-year night it was
 * bought for, so the guard ordinal must equal today's ordinal. Agronomy,
 * observation and water status all call this instead of carrying their own
 * comparison (FR-03).
 */
export function frostGuardActiveOn(
  guardOrdinal: number | undefined,
  yearIndex: number,
  day: number,
): boolean {
  return (
    guardOrdinal !== undefined &&
    guardOrdinal === cropDayOrdinal(yearIndex, day)
  );
}

/** Field-facing water budget for status reads that do not open the water tool. */
export interface FieldWaterBudgetView {
  readonly fieldId: string;
  readonly rightsMl: number;
  readonly usedMl: number;
  readonly remainingMl: number;
  readonly wellCapacityLpm: number;
  /** Well capacity after condition and the active drought cut, LPM. */
  readonly droughtAdjustedWellCapacityLpm: number;
  /** Bounded 0..1 drought severity applied to the adjusted capacity. */
  readonly droughtSeverity: number;
  /**
   * Where the displayed right comes from: `purchased` is persisted in state,
   * `default` is the lazily created home-yard well `irrigate_field` would
   * resolve, and `none` means neither exists. Keeps the readout in parity with
   * the write path.
   */
  readonly rightSource: 'purchased' | 'default' | 'none';
  readonly lastIrrigationDay?: number;
  readonly lastIrrigationYearIndex?: number;
  readonly windowAdvice: IrrigationWindowAdvice;
  readonly winterisation: WinterisationStatus;
  readonly waterPriorityAdvisory?: WaterPriorityAdvisory;
}

export interface WaterPriorityAdvisory {
  readonly fieldId: string;
  readonly priorityYear: number | null;
  readonly droughtSeverity: number;
  readonly seniority: number;
  readonly curtailmentRisk: number;
  readonly basis: 'persisted-right' | 'no-right';
}

export function waterPriorityAdvisory(
  state: FarmState,
  fieldId: string,
): WaterPriorityAdvisory {
  const rights = (state.water?.rights ?? []).filter(
    (right) => right.id === permitId(fieldId),
  );
  const priorityYears = rights
    .map((right) => right.priorityYear)
    .filter((year): year is number => year !== undefined);
  const priorityYear =
    priorityYears.length === 0 ? null : Math.min(...priorityYears);
  const droughtSeverity = clamp(droughtSeverityForState(state), 0, 1);
  const age =
    priorityYear === null
      ? 0
      : Math.max(0, state.clock.yearIndex - priorityYear);
  const seniority = Math.max(0, Math.min(1, age / 10));
  return {
    fieldId,
    priorityYear,
    droughtSeverity: Math.round(droughtSeverity * 100) / 100,
    seniority: Math.round(seniority * 100) / 100,
    curtailmentRisk: Math.round(droughtSeverity * (1 - seniority) * 100) / 100,
    basis: priorityYear === null ? 'no-right' : 'persisted-right',
  };
}

/**
 * Reads a field's rights, annual cap, use, well capacity, last irrigation and
 * window advice from state. The readout owner can place this on a field row so
 * an agent sees the water budget without opening a separate water-status tool.
 */
export function fieldWaterBudgetView(
  state: FarmState,
  field: FieldState,
): FieldWaterBudgetView {
  const yearWater = normalisedWaterForYear(
    state.water,
    state.clock.yearIndex,
    state.clock.day,
  );
  const persistedRights = (yearWater.rights ?? []).filter(
    (right) => right.id === permitId(field.id),
  );
  const persistedWells = (yearWater.wells ?? []).filter(
    (well) => well.id === wellId(field.id),
  );
  // Resolve the same lazily created right/well that `irrigate_field` uses so
  // the readout and the write path cannot disagree about the home-yard well.
  // Only resolve when no persisted right exists: a held right's year rollover
  // is applied to the readout copy above by `normalisedWaterForYear`.
  const resolved =
    persistedRights.length > 0
      ? undefined
      : ensureFieldWater(
          state.water,
          field,
          state.clock.yearIndex,
          field.parcelFeatures,
          state.clock.day,
        );
  const rights = resolved === undefined ? persistedRights : [resolved.right];
  const wells = resolved === undefined ? persistedWells : [resolved.well];
  const rightSource: FieldWaterBudgetView['rightSource'] =
    resolved === undefined
      ? persistedRights.length > 0
        ? 'purchased'
        : 'none'
      : 'default';
  const rightsMl = rights.reduce(
    (total, right) => total + right.annualLimitMl,
    0,
  );
  const usedMl = rights.reduce((total, right) => total + right.usedMl, 0);
  const last = (state.water?.irrigationEvents ?? [])
    .filter((event) => event.fieldId === field.id)
    .reduce<{ readonly yearIndex: number; readonly day: number } | undefined>(
      (latest, event) => {
        if (
          latest === undefined ||
          cropDayOrdinal(event.yearIndex, event.day) >
            cropDayOrdinal(latest.yearIndex, latest.day)
        ) {
          return { yearIndex: event.yearIndex, day: event.day };
        }
        return latest;
      },
      undefined,
    );
  const droughtSeverity = clamp(droughtSeverityForState(state), 0, 1);
  const wellCapacityLpm = wells.reduce(
    (total, well) => total + Math.max(0, well.capacityLpm),
    0,
  );
  const droughtAvailability = droughtAvailabilityForSource(
    rights[0]?.sourceType ?? 'well',
    droughtSeverity,
    rights[0]?.sourceId,
  );
  const droughtAdjustedWellCapacityLpm =
    Math.round(
      wells.reduce(
        (total, well) =>
          total +
          Math.max(0, well.capacityLpm) *
            (clamp(well.condition ?? 100, 0, 100) / 100),
        0,
      ) *
        droughtAvailability *
        100,
    ) / 100;
  const advisoryState =
    resolved === undefined ? state : { ...state, water: resolved.water };
  return {
    fieldId: field.id,
    rightsMl,
    usedMl,
    remainingMl: rights.reduce(
      (total, right) => total + remainingMlForRight(right, droughtSeverity),
      0,
    ),
    wellCapacityLpm,
    droughtAdjustedWellCapacityLpm,
    droughtSeverity: Math.round(droughtSeverity * 100) / 100,
    rightSource,
    ...(last === undefined
      ? {}
      : {
          lastIrrigationDay: last.day,
          lastIrrigationYearIndex: last.yearIndex,
        }),
    windowAdvice: irrigationWindowAdvice(
      field.cropStand?.cropId,
      field.cropStand?.stage,
    ),
    winterisation: winterisationStatus({
      ...(field.winterisedYearIndex === undefined
        ? {}
        : { winterisedYearIndex: field.winterisedYearIndex }),
      ...(field.winterisedDay === undefined
        ? {}
        : { winterisedDay: field.winterisedDay }),
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    }),
    waterPriorityAdvisory: waterPriorityAdvisory(advisoryState, field.id),
  };
}
