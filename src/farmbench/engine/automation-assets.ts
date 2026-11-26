/**
 * Purchased automation assets (capital layer).
 *
 * Standing Night rules are free intents; an installed asset is the priced
 * equipment that turns an intent into reliable execution. Eligibility is a
 * scale gate, so a small operation cannot buy automation it could not justify.
 */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { installGenerator, powerAvailable } from './power-system.ts';
import type { FarmState } from './state/types.ts';

/** Published automation asset kinds. */
export const AUTOMATION_ASSET_KINDS = [
  'auto_feeder',
  'robotic_milker',
  'auto_scraper',
  'ventilation_controller',
  'irrigation_controller',
  'grain_dryer_controller',
  'egg_collector',
  'generator_auto_transfer',
  'security_camera',
] as const;

/** One automation asset kind. */
export type AutomationAssetKind = (typeof AUTOMATION_ASSET_KINDS)[number];

/** Published cost/scale profile for an automation asset. */
export interface AutomationAssetProfile {
  readonly label: string;
  readonly capitalCents: number;
  readonly annualMaintenanceCents: number;
  readonly powerKw: number;
  /** Owner hours removed by the asset. */
  readonly hoursSavedPerDay: number;
  /** Human hours still required even when the asset runs. */
  readonly labourHoursStillRequiredPerDay: number;
  /** Minimum enterprise scale (head or acres) for eligibility. */
  readonly minScale: number;
  /** Scale source: livestock head or field acres. */
  readonly scaleBasis: 'head' | 'acres';
  /** Night rule this asset enables. */
  readonly ruleKind: string;
  /** Installed backup generation capacity, for generator assets. */
  readonly generationKw?: number;
  /** Fuel delivered with the install, for generator assets. */
  readonly fuelReserveL?: number;
}

/** Provisional capital and labour profiles (source register tracked). */
// @lat: [[scheduler#Work scheduling#Standing night automations]]
export const AUTOMATION_ASSET_PROFILES: Readonly<
  Record<AutomationAssetKind, AutomationAssetProfile>
> = {
  auto_feeder: {
    label: 'Automated feed delivery',
    capitalCents: 2_500_000,
    annualMaintenanceCents: 180_000,
    powerKw: 3,
    hoursSavedPerDay: 1.5,
    labourHoursStillRequiredPerDay: 0.5,
    minScale: 40,
    scaleBasis: 'head',
    ruleKind: 'auto_feeder',
  },
  robotic_milker: {
    label: 'Robotic milker',
    capitalCents: 18_000_000,
    annualMaintenanceCents: 900_000,
    powerKw: 6,
    hoursSavedPerDay: 4,
    labourHoursStillRequiredPerDay: 1.5,
    minScale: 40,
    scaleBasis: 'head',
    ruleKind: 'set_milking',
  },
  auto_scraper: {
    label: 'Automatic manure scraper',
    capitalCents: 4_000_000,
    annualMaintenanceCents: 240_000,
    powerKw: 2,
    hoursSavedPerDay: 1,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 60,
    scaleBasis: 'head',
    ruleKind: 'overnight_work_continuation',
  },
  ventilation_controller: {
    label: 'Ventilation controller',
    capitalCents: 1_800_000,
    annualMaintenanceCents: 120_000,
    powerKw: 4,
    hoursSavedPerDay: 0.75,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 40,
    scaleBasis: 'head',
    ruleKind: 'frost_heater',
  },
  irrigation_controller: {
    label: 'Irrigation controller',
    capitalCents: 1_200_000,
    annualMaintenanceCents: 90_000,
    powerKw: 2,
    hoursSavedPerDay: 0.5,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 40,
    scaleBasis: 'acres',
    ruleKind: 'irrigation_timer',
  },
  grain_dryer_controller: {
    label: 'Grain dryer controller',
    capitalCents: 900_000,
    annualMaintenanceCents: 70_000,
    powerKw: 8,
    hoursSavedPerDay: 0.5,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 60,
    scaleBasis: 'acres',
    ruleKind: 'overnight_work_continuation',
  },
  egg_collector: {
    label: 'Automated egg collector',
    capitalCents: 3_200_000,
    annualMaintenanceCents: 200_000,
    powerKw: 2,
    hoursSavedPerDay: 1.25,
    labourHoursStillRequiredPerDay: 0.5,
    minScale: 200,
    scaleBasis: 'head',
    ruleKind: 'overnight_work_continuation',
  },
  generator_auto_transfer: {
    label: 'Generator with automatic transfer',
    generationKw: 20,
    fuelReserveL: 200,
    capitalCents: 2_800_000,
    annualMaintenanceCents: 160_000,
    powerKw: 0,
    hoursSavedPerDay: 0,
    labourHoursStillRequiredPerDay: 0.1,
    minScale: 0,
    scaleBasis: 'acres',
    ruleKind: 'security',
  },
  security_camera: {
    label: 'Yard security camera',
    capitalCents: 400_000,
    annualMaintenanceCents: 30_000,
    powerKw: 0.5,
    hoursSavedPerDay: 0.1,
    labourHoursStillRequiredPerDay: 0,
    minScale: 0,
    scaleBasis: 'acres',
    ruleKind: 'security',
  },
};

/** One installed automation asset. */
export interface AutomationAssetState {
  readonly id: string;
  readonly kind: AutomationAssetKind;
  readonly linkedId?: string;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly conditionPct: number;
}

/** Installed automation assets on extended state. */
export interface AutomationAssetStateCollection {
  readonly assets: readonly AutomationAssetState[];
}

/** Upper bound on installed automation assets. */
export const MAX_AUTOMATION_ASSETS = 20;

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly automationAssets?: AutomationAssetStateCollection;
  }
}

/** True when a string names a published automation asset. */
export function isAutomationAssetKind(
  value: string,
): value is AutomationAssetKind {
  return Object.hasOwn(AUTOMATION_ASSET_PROFILES, value);
}

/** Enterprise scale available for an asset's scale basis. */
export function scaleFor(state: FarmState, basis: 'head' | 'acres'): number {
  return basis === 'head'
    ? state.livestock.reduce((total, herd) => total + Math.max(0, herd.head), 0)
    : state.fields.reduce(
        (total, field) => total + Math.max(0, field.acres),
        0,
      );
}

/** Result of an automation purchase. */
export type AutomationResult =
  | { readonly ok: true; readonly state: FarmState; readonly costCents: number }
  | { readonly ok: false; readonly code: string };

/** Buys and installs one automation asset after scale and cash gates. */
export function buyAutomationAsset(
  state: FarmState,
  kind: AutomationAssetKind,
  linkedId: string | undefined,
  clock: SimClock,
): AutomationResult {
  const profile = AUTOMATION_ASSET_PROFILES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (scaleFor(state, profile.scaleBasis) < profile.minScale) {
    return { ok: false, code: 'SCALE_NOT_MET' };
  }
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  if (assets.length >= MAX_AUTOMATION_ASSETS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const asset: AutomationAssetState = {
    id: `AUTO-ASSET-${assets.length + 1}`,
    kind,
    ...(linkedId === undefined ? {} : { linkedId }),
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    conditionPct: 100,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Automation purchase: ${profile.label}`,
    [
      {
        accountId: 'equipment',
        direction: 'debit',
        amountCents: profile.capitalCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: profile.capitalCents,
      },
    ],
  );
  const purchased: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: { assets: [...assets, asset] },
    },
  };
  return {
    ok: true,
    costCents: profile.capitalCents,
    state:
      kind === 'generator_auto_transfer'
        ? installGenerator(
            purchased,
            profile.generationKw ?? 0,
            profile.fuelReserveL ?? 0,
          )
        : purchased,
  };
}

/**
 * Books one Night of use on an asset, wearing its condition by one point.
 * Servicing restores it; a worn-out asset stops being returned by
 * {@link assetForRule}, which is what makes upkeep a real obligation.
 */
export function useAutomationAsset(
  state: FarmState,
  assetId: string,
):
  | { readonly state: FarmState; readonly asset: AutomationAssetState }
  | undefined {
  const assets = state.extendedSystems?.automationAssets?.assets;
  if (assets === undefined) return undefined;
  const index = assets.findIndex((candidate) => candidate.id === assetId);
  const asset = assets[index];
  if (asset === undefined || asset.conditionPct <= 0) return undefined;
  const worn = [...assets];
  worn[index] = { ...asset, conditionPct: asset.conditionPct - 1 };
  return {
    asset: worn[index] as AutomationAssetState,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        automationAssets: { assets: worn },
      },
    },
  };
}

/**
 * Rated electrical draw of the serviced automation fleet, in kW.
 *
 * `powerKw` is a published profile field; this is its single consumer. The
 * Night pass uses it to size backup generation and the status tool reports it
 * so an agent can see whether another high-draw asset can be added safely.
 */
export function automationLoadKw(state: FarmState): number {
  return (state.extendedSystems?.automationAssets?.assets ?? [])
    .filter((asset) => asset.conditionPct > 0)
    .reduce(
      (total, asset) =>
        total + (AUTOMATION_ASSET_PROFILES[asset.kind]?.powerKw ?? 0),
      0,
    );
}

/** True when backup generation can carry the current automation load. */
export function automationLoadWithinBackup(state: FarmState): boolean {
  const power = state.extendedSystems?.power;
  if (power === undefined || power.gridUp) return true;
  return power.generatorKw >= automationLoadKw(state);
}

/** Number of serviced security cameras that are installed and powered. */
export function installedSecurityCameras(state: FarmState): number {
  return (state.extendedSystems?.automationAssets?.assets ?? []).filter(
    (asset) =>
      asset.kind === 'security_camera' &&
      asset.conditionPct > 0 &&
      powerAvailable(state),
  ).length;
}

/** Returns a serviced asset for a rule kind, if one is installed. */
export function assetForRule(
  state: FarmState,
  ruleKind: string,
  targetId?: string,
): AutomationAssetState | undefined {
  return (state.extendedSystems?.automationAssets?.assets ?? []).find(
    (asset) =>
      AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind === ruleKind &&
      asset.conditionPct > 0 &&
      (targetId === undefined ||
        asset.linkedId === undefined ||
        asset.linkedId === targetId),
  );
}

/** Services an installed asset back to full condition for its annual fee. */
export function serviceAutomationAsset(
  state: FarmState,
  assetId: string,
  clock: SimClock,
): AutomationResult {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  const index = assets.findIndex((candidate) => candidate.id === assetId);
  const asset = assets[index];
  if (asset === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const costCents =
    AUTOMATION_ASSET_PROFILES[asset.kind]?.annualMaintenanceCents ?? 0;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Automation service: ${asset.kind}`,
    [
      { accountId: 'equipment', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const serviced = [...assets];
  serviced[index] = { ...asset, conditionPct: 100 };
  return {
    ok: true,
    costCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        automationAssets: { assets: serviced },
      },
    },
  };
}

/** Condition at or below which an installed asset is due for service. */
export const AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10;

/** Observation-facing service, deadline and condition data for one asset. */
export interface AutomationAssetServiceInfo {
  readonly assetId: string;
  readonly kind: AutomationAssetKind;
  readonly conditionPct: number;
  readonly serviceDue: boolean;
  readonly wornOut: boolean;
  readonly serviceCostCents: number;
  readonly enablingTool: 'service_automation';
  /** Optimistic named deadline, assuming the asset works one night per day. */
  readonly serviceDueDay: number;
}

/** Structured service/deadline data consumed by observation builders. */
export interface AutomationServiceObservation {
  readonly assets: readonly AutomationAssetServiceInfo[];
  readonly serviceDueCount: number;
  readonly wornOutCount: number;
  readonly lowestConditionPct: number;
  readonly nextServiceCostCents: number;
}

/** Publishes asset condition and due-service deadlines to the observation seam. */
export function automationServiceObservation(
  state: FarmState,
): AutomationServiceObservation {
  const day = state.clock.day;
  const assets = (state.extendedSystems?.automationAssets?.assets ?? []).map(
    (asset): AutomationAssetServiceInfo => {
      const serviceDue =
        asset.conditionPct <= AUTOMATION_SERVICE_DUE_CONDITION_PCT;
      return {
        assetId: asset.id,
        kind: asset.kind,
        conditionPct: asset.conditionPct,
        serviceDue,
        wornOut: asset.conditionPct <= 0,
        serviceCostCents:
          AUTOMATION_ASSET_PROFILES[asset.kind]?.annualMaintenanceCents ?? 0,
        enablingTool: 'service_automation',
        serviceDueDay:
          day +
          Math.max(
            0,
            asset.conditionPct - AUTOMATION_SERVICE_DUE_CONDITION_PCT,
          ),
      };
    },
  );
  const due = assets.filter((asset) => asset.serviceDue);
  return {
    assets,
    serviceDueCount: due.length,
    wornOutCount: assets.filter((asset) => asset.wornOut).length,
    lowestConditionPct: assets.reduce(
      (lowest, asset) => Math.min(lowest, asset.conditionPct),
      100,
    ),
    nextServiceCostCents:
      due.length === 0
        ? 0
        : Math.min(...due.map((asset) => asset.serviceCostCents)),
  };
}

/** Alert describing a worn-out or service-due automation asset. */
export interface AutomationAssetConditionAlert {
  readonly code: 'AUTOMATION_ASSET_WORN_OUT' | 'AUTOMATION_SERVICE_DUE';
  readonly id: string;
  readonly message: string;
  readonly enablingTool: 'service_automation' | 'buy_automation';
  readonly assetId: string;
  readonly conditionPct: number;
}

/** Condition alerts with the enabling tool that resolves each one. */
export function automationAssetConditionAlerts(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
  day: number = state.clock.day,
): readonly AutomationAssetConditionAlert[] {
  return automationServiceObservation(state)
    .assets.filter((asset) => asset.serviceDue)
    .map((asset): AutomationAssetConditionAlert => {
      if (asset.wornOut) {
        return {
          code: 'AUTOMATION_ASSET_WORN_OUT',
          id: `automation:condition:worn:${yearIndex}:${day}:${asset.assetId}`,
          message: `Automation asset ${asset.assetId} (${asset.kind}) is worn out; buy_automation replaces it`,
          enablingTool: 'buy_automation',
          assetId: asset.assetId,
          conditionPct: asset.conditionPct,
        };
      }
      return {
        code: 'AUTOMATION_SERVICE_DUE',
        id: `automation:condition:service:${yearIndex}:${day}:${asset.assetId}`,
        message: `Automation asset ${asset.assetId} (${asset.kind}) is at ${asset.conditionPct}% condition; service_automation restores it for ${asset.serviceCostCents} cents`,
        enablingTool: 'service_automation',
        assetId: asset.assetId,
        conditionPct: asset.conditionPct,
      };
    });
}
