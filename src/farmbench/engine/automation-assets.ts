/**
 * Purchased automation assets (capital layer).
 *
 * Standing Night rules are free intents; an installed asset is the priced
 * equipment that turns an intent into reliable execution. Eligibility is a
 * scale gate, so a small operation cannot buy automation it could not justify.
 */
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { nextSequenceAfter, uniqueNoticeId } from '../core/ids.ts';
import {
  AUTOMATION_ASSET_KINDS,
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  AUTOMATION_POWER_KW,
  type AutomationAssetKind,
  automationRepairCostCents,
} from './automation-profiles.ts';
import type { SimClock } from './clock.ts';
import { DIRECT_LABOUR_CENTS_PER_HOUR } from './direct-channels.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  applyPowerAvailabilityBucket,
  GENERATOR_REGISTRATION_FUEL_L,
  GENERATOR_REGISTRATION_KW,
  installedAutomationLoadKw,
  installGenerator,
  powerAvailable,
} from './power-system.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Automation and energy entities]]
export {
  AUTOMATION_ASSET_KINDS,
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  AUTOMATION_POWER_KW,
  type AutomationAssetKind,
  type AutomationAssetProfile,
} from './automation-profiles.ts';

/** One installed automation asset. */
export interface AutomationAssetState {
  readonly id: string;
  readonly kind: AutomationAssetKind;
  readonly linkedId?: string;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly conditionPct: number;
  /**
   * Crop year in which the annual maintenance charge was last posted. Purpose:
   * the dated idempotency stamp for the year-boundary Night charge. Owner:
   * automation asset state; Sync: set only by the Night maintenance pass, never
   * by a caller or by `service_automation` (which is a repair, not billing).
   */
  readonly lastMaintenanceYearIndex?: number;
}

/** Installed automation assets on extended state. */
export interface AutomationAssetStateCollection {
  readonly assets: readonly AutomationAssetState[];
}

/** Published cap on standing automation rules; the state invariant bounds the same list. */
export const MAX_AUTOMATION_RULES = 400;

/**
 * Published condition points one executed Night removes from an asset, read
 * from the profile row so a profile edit moves wear without touching the Night
 * loop. Owner: automation asset profiles; Sync: both `useAutomationAsset` and
 * `wearGeneratorSwitch` call this.
 */
export function automationWearPerNight(kind: AutomationAssetKind): number {
  return AUTOMATION_ASSET_PROFILES[kind]?.wearPerNight ?? 0;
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

/**
 * True when an asset kind is farm-wide: its Night effect reads no linked
 * enterprise, so a distinct `linkedId` cannot scope a second unit and is
 * ignored on purchase. Purpose: keep the purchase handler and the duplicate
 * gate on one list instead of re-deriving it per caller. Owner: automation
 * assets; Sync: `buyAutomationAsset` treats these kinds as `linkedIdIgnored`.
 */
export function isFarmWideAutomationAsset(kind: AutomationAssetKind): boolean {
  return (
    kind === 'grain_dryer_controller' ||
    kind === 'security_camera' ||
    kind === 'generator_auto_transfer'
  );
}

/**
 * Enterprise scale available for an asset's scale basis, optionally narrowed to the
 * enterprise it serves; callers never supply a scale value.
 */
export function scaleFor(
  state: FarmState,
  basis: 'head' | 'acres',
  filter?: {
    readonly herd?: (herd: FarmState['livestock'][number]) => boolean;
    readonly field?: (field: FarmState['fields'][number]) => boolean;
    readonly onlyId?: string;
  },
): number {
  const within = (id: string): boolean =>
    filter?.onlyId === undefined ||
    filter.onlyId === '' ||
    filter.onlyId === id;
  return basis === 'head'
    ? state.livestock.reduce(
        (total, herd) =>
          total +
          (within(herd.id) && (filter?.herd?.(herd) ?? true)
            ? Math.max(0, herd.head)
            : 0),
        0,
      )
    : state.fields.reduce(
        (total, field) =>
          total +
          (within(field.id) && (filter?.field?.(field) ?? true)
            ? Math.max(0, field.acres)
            : 0),
        0,
      );
}

/**
 * Scale of the enterprise a specific asset kind serves. Purpose: stop a beef
 * herd from buying a robotic milker or a dryland field from buying an irrigation
 * controller. Owner: automation assets; Sync: the predicates mirror the effect
 * scopes in [[src/farmbench/engine/automation-effects.ts#applyAutomationEffect]].
 */
/**
 * True when a field carries a tracked, serviceable pivot for the irrigation
 * controller: an explicit uniformity reading, a parcel that publishes the
 * `irrigation_pivot` feature, or an owned pivot machine installed on the field.
 * Purpose: an opening pivot parcel or an owned machine must not be hidden behind
 * an unset `pivotUniformityPct`. Owner: automation assets; Sync: mirrors the
 * `needsPivot` gate and the `irrigation_pivot` machine predicate in the Night
 * loop (`irrigationPivotFor`).
 */
export function hasTrackedPivot(
  state: FarmState,
  field: FarmState['fields'][number],
): boolean {
  if (field.pivotUniformityPct !== undefined) return true;
  if (field.parcelFeatures?.includes('irrigation_pivot') === true) return true;
  return (state.machinery?.machines ?? []).some(
    (machine) =>
      machine.equipmentId === 'irrigation_pivot' &&
      machine.installedFieldId === field.id,
  );
}

export function scaleForAsset(
  state: FarmState,
  kind: AutomationAssetKind,
  linkedId?: string,
): number {
  const profile = AUTOMATION_ASSET_PROFILES[kind];
  const species = profile.targetSpeciesIds;
  return scaleFor(state, profile.scaleBasis, {
    ...(species === undefined
      ? {}
      : {
          herd: (herd: FarmState['livestock'][number]) =>
            species.includes(herd.speciesId),
        }),
    ...(profile.needsPivot === true
      ? {
          field: (field: FarmState['fields'][number]) =>
            hasTrackedPivot(state, field),
        }
      : {}),
    ...(linkedId === undefined ? {} : { onlyId: linkedId }),
  });
}

/** Result of an automation purchase. */
export type AutomationResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly costCents: number;
      /** Minted asset id (`buyAutomationAsset` only), so a caller can bind a rule without re-reading status. */
      readonly assetId?: string;
    }
  | { readonly ok: false; readonly code: string };

// @lat: [[scheduler#Work scheduling#Capital automation]]
/** Buys and installs one automation asset after scale and cash gates. */
export function buyAutomationAsset(
  state: FarmState,
  kind: AutomationAssetKind,
  linkedId: string | undefined,
  clock: SimClock,
): AutomationResult {
  const profile = AUTOMATION_ASSET_PROFILES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (kind === 'auto_feeder' && (linkedId === undefined || linkedId === '')) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  // Kinds whose Night effect reads no linked enterprise are farm-wide, so a
  // distinct `linkedId` cannot scope a second unit: refuse same-kind duplicates
  // outright instead of letting a new id bypass the one-time purchase gate.
  const linkedIdIgnored = isFarmWideAutomationAsset(kind);
  if (!linkedIdIgnored && linkedId !== undefined && linkedId !== '') {
    const exists =
      profile.scaleBasis === 'head'
        ? state.livestock.some((herd) => herd.id === linkedId)
        : state.fields.some((field) => field.id === linkedId);
    if (!exists) return { ok: false, code: 'UNKNOWN_ID' };
  }
  // A second unit of the same kind (or a second link to the same enterprise)
  // is refused before any cash or ledger posting; the generator install is
  // likewise a one-time event, not additive capacity from a duplicate switch.
  const storedLinkedId = linkedIdIgnored ? undefined : linkedId;
  const duplicate = assets.some(
    (asset) =>
      asset.kind === kind &&
      (linkedIdIgnored ||
      storedLinkedId === undefined ||
      asset.linkedId === undefined
        ? true
        : asset.linkedId === storedLinkedId),
  );
  if (duplicate) return { ok: false, code: 'ALREADY_INSTALLED' };
  if (scaleForAsset(state, kind, storedLinkedId) < profile.minScale) {
    return { ok: false, code: 'SCALE_NOT_MET' };
  }
  if (assets.length >= MAX_AUTOMATION_ASSETS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const sequence = nextSequenceAfter(
    'AUTO-ASSET',
    assets,
    state.programsState?.funds?.['automation_asset_seq'],
  );
  const asset: AutomationAssetState = {
    id: `AUTO-ASSET-${sequence}`,
    kind,
    ...(storedLinkedId === undefined || storedLinkedId === ''
      ? {}
      : { linkedId: storedLinkedId }),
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
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: {
        ...(state.programsState?.funds ?? {}),
        automation_asset_seq: sequence,
      },
    },
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: { assets: [...assets, asset] },
    },
  };
  return {
    ok: true,
    costCents: profile.capitalCents,
    assetId: asset.id,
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
 * Books one Night of use on an asset, wearing its condition by the published
 * annual-equivalent wear per Night. Servicing restores it; a worn-out asset
 * stops being returned by {@link assetForRule}, which is what makes upkeep a
 * real obligation.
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
  worn[index] = {
    ...asset,
    conditionPct: Math.max(
      0,
      asset.conditionPct - automationWearPerNight(asset.kind),
    ),
  };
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
 * Rated electrical draw of the serviced automation fleet in kW, reduced by the same
 * power seam that sizes backup generation.
 */
export function automationLoadKw(state: FarmState): number {
  return installedAutomationLoadKw(state);
}

/**
 * True when power reaches the installed automation load, through the power
 * seam's single availability decision. This is the same predicate as
 * `powerAvailable` (grid up, or a usable generator covering the load), exposed
 * under the automation-side name for observation; Night gates should test
 * `powerAvailable` once rather than AND/OR both.
 */
export function automationLoadWithinBackup(state: FarmState): boolean {
  return powerAvailable(state);
}

/**
 * True when a generator covers the installed automation load on its own,
 * regardless of the current grid state (GAT-06). With no load there is nothing
 * to cover; a generator is required only when a load exists.
 */
export function automationBackupCoversLoad(state: FarmState): boolean {
  const loadKw = automationLoadKw(state);
  if (loadKw <= 0) return true;
  const capacityKw = state.extendedSystems?.power?.generatorKw ?? 0;
  return capacityKw > 0 && capacityKw >= loadKw;
}

/** One automation asset paused because its power dependency is unmet. */
export interface PausedAutomationAsset {
  readonly assetId: string;
  readonly kind: AutomationAssetKind;
  readonly loadKw: number;
  /** Machine-readable reason the asset did not run; matches the Night pass. */
  readonly reason: 'power_unavailable';
}

// @lat: [[land-water#Land, leases, and water#Farm utilities#Infrastructure inventory and power]]
/**
 * Serviced automation assets whose power dependency is unmet, from the same gate the
 * Night pass uses; assets with no rated draw are never paused.
 */
export function pausedAutomationAssetsForState(
  state: FarmState,
): readonly PausedAutomationAsset[] {
  if (automationLoadWithinBackup(state)) return [];
  return (state.extendedSystems?.automationAssets?.assets ?? [])
    .filter(
      (asset) =>
        asset.conditionPct > 0 && (AUTOMATION_POWER_KW[asset.kind] ?? 0) > 0,
    )
    .map((asset) => ({
      assetId: asset.id,
      kind: asset.kind,
      loadKw: AUTOMATION_POWER_KW[asset.kind] ?? 0,
      reason: 'power_unavailable' as const,
    }));
}

// @lat: [[land-water#Land, leases, and water#Farm security]]
/**
 * Security cameras that were actually monitored on the current Night tick.
 * Purpose: a camera worn to 0% by the same Night's wear step still did its
 * Night's work, so the finance theft pass (which runs after the scheduler)
 * must still credit its deterrence for that Night. Owner: automation assets;
 * Sync: `runNightAutomations` records `assetId` on each applied execution.
 */
function monitoredSecurityCameraIdsThisNight(
  state: FarmState,
): ReadonlySet<string> {
  const night = state.extendedSystems?.lastAutomationNight;
  if (
    night === undefined ||
    night.yearIndex !== state.clock.yearIndex ||
    night.day !== state.clock.day
  ) {
    return new Set();
  }
  const ids = new Set<string>();
  for (const execution of night.executions) {
    if (execution.assetId === undefined) continue;
    if (!execution.applied && execution.monitored !== true) continue;
    const asset = (state.extendedSystems?.automationAssets?.assets ?? []).find(
      (candidate) => candidate.id === execution.assetId,
    );
    if (asset?.kind === 'security_camera') ids.add(execution.assetId);
  }
  return ids;
}

/**
 * Number of serviced, powered security cameras that are actually in service.
 * Purpose: an unbound camera is idle and earns no deterrence share, and a
 * camera worn out on the Night it monitored still counts for that Night.
 * Owner: automation assets; Sync: mirrors `boundAssetIdsForRules` and the Night
 * execution log; consumed by `theftDeterrenceBreakdown`.
 */
export function installedSecurityCameras(state: FarmState): number {
  const cameras = (
    state.extendedSystems?.automationAssets?.assets ?? []
  ).filter((asset) => asset.kind === 'security_camera');
  if (cameras.length === 0) return 0;
  if (!powerAvailable(state)) return 0;
  const bound = boundAssetIdsForRules(state);
  const monitored = monitoredSecurityCameraIdsThisNight(state);
  return cameras.filter(
    (asset) =>
      monitored.has(asset.id) ||
      (asset.conditionPct > 0 && bound.has(asset.id)),
  ).length;
}

/**
 * Serviced assets that could execute a rule kind, ignoring rule bindings.
 */
export function assetsForRuleKind(
  state: FarmState,
  ruleKind: string,
): readonly AutomationAssetState[] {
  return (state.extendedSystems?.automationAssets?.assets ?? []).filter(
    (asset) =>
      AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind === ruleKind &&
      asset.conditionPct > 0,
  );
}

/**
 * Serviced asset for a rule kind honouring an exact `assetId` binding; ambiguous or
 * worn-out matches return undefined so the Night advisory asks for an explicit bind.
 */
export function assetForRule(
  state: FarmState,
  ruleKind: string,
  targetId?: string,
  assetId?: string,
): AutomationAssetState | undefined {
  const candidates = assetsForRuleKind(state, ruleKind);
  if (assetId !== undefined) {
    return candidates.find(
      (asset) =>
        asset.id === assetId &&
        (targetId === undefined ||
          asset.linkedId === undefined ||
          asset.linkedId === targetId),
    );
  }
  if (targetId !== undefined) {
    const exact = candidates.filter((asset) => asset.linkedId === targetId);
    if (exact.length === 1) return exact[0];
    if (exact.length > 1) return undefined;
    const unscoped = candidates.filter((asset) => asset.linkedId === undefined);
    return unscoped.length === 1 ? unscoped[0] : undefined;
  }
  return candidates.length === 1 ? candidates[0] : undefined;
}

/**
 * Asset ids that enabled Night rules actually bind. Purpose: make the rule
 * layer authoritative — an asset with no enabled rule stays idle. Owner:
 * automation assets; Sync: rules without `assetId` bind only when `assetForRule`
 * resolves exactly one serviced asset, so an ambiguous shared rule kind binds
 * none instead of silently picking the first.
 */
export function boundAssetIdsForRules(state: FarmState): ReadonlySet<string> {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  const bound = new Set<string>();
  for (const rule of state.automation?.rules ?? []) {
    if (!rule.enabled) continue;
    const asset = assetForRule(
      state,
      rule.kind,
      rule.herdId ?? rule.fieldId,
      rule.assetId,
    );
    if (asset !== undefined && assets.some((item) => item.id === asset.id)) {
      bound.add(asset.id);
    }
  }
  return bound;
}

// @lat: [[scheduler#Work scheduling#Crew capacity caveat]]
/**
 * Installed assets that can actually deliver tonight: condition above zero,
 * bound to an enabled rule, and powered. Purpose: an unbound, disabled-rule,
 * worn-out or unpowered asset must not earn its published labour credit while
 * its still-required hands are also charged. Owner: automation assets; Sync:
 * mirrors the Night loop, which runs only `boundAssetIdsForRules` assets with
 * condition above zero and power available.
 */
export function activeAutomationAssetsForState(
  state: FarmState,
): readonly AutomationAssetState[] {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  if (assets.length === 0) return [];
  if (!powerAvailable(state)) return [];
  const bound = boundAssetIdsForRules(state);
  return assets.filter(
    (asset) => asset.conditionPct > 0 && bound.has(asset.id),
  );
}

// @lat: [[scheduler#Work scheduling#Crew capacity caveat]]
/**
 * Published labour effect of the active automation fleet in hours/day: hours
 * saved, hours still required, and the net booked back at the direct-labour
 * rate. Only assets that are serviced and bound by an enabled rule count; an
 * installed but idle asset contributes no net saving. Purpose: make the
 * profile labour saving reflect earned capacity. Owner: automation assets;
 * Sync: the scheduler budget and the Night labour charge both read this.
 */
export function automationLabourHoursForState(state: FarmState): {
  readonly hoursSavedPerDay: number;
  readonly hoursStillRequiredPerDay: number;
  readonly netHoursSavedPerDay: number;
  readonly assetCount: number;
  readonly installedAssetCount: number;
} {
  const allAssets = state.extendedSystems?.automationAssets?.assets ?? [];
  const assets = activeAutomationAssetsForState(state);
  const hoursSavedPerDay = assets.reduce(
    (total, asset) =>
      total + (AUTOMATION_ASSET_PROFILES[asset.kind]?.hoursSavedPerDay ?? 0),
    0,
  );
  const hoursStillRequiredPerDay = assets.reduce(
    (total, asset) =>
      total +
      (AUTOMATION_ASSET_PROFILES[asset.kind]?.labourHoursStillRequiredPerDay ??
        0),
    0,
  );
  return {
    hoursSavedPerDay,
    hoursStillRequiredPerDay,
    netHoursSavedPerDay: Math.max(
      0,
      Math.round((hoursSavedPerDay - hoursStillRequiredPerDay) * 100) / 100,
    ),
    assetCount: assets.length,
    installedAssetCount: allAssets.length,
  };
}

/**
 * First-year maintenance charge for an asset installed on `installDay`: a
 * day-1 asset pays the full annual fee, a mid-year asset is prorated by the
 * days remaining. Purpose: `buy_automation` must disclose the exact first Night
 * charge the Night loop will post. Owner: automation assets; Sync: the proration
 * here is the single authority both the disclosure and the charge read.
 */
export function firstYearMaintenanceCents(
  kind: AutomationAssetKind,
  installDay: number,
): number {
  const annual = AUTOMATION_ASSET_PROFILES[kind]?.annualMaintenanceCents ?? 0;
  const remainingDays =
    installDay <= 1
      ? DAYS_PER_CROP_YEAR
      : Math.max(0, DAYS_PER_CROP_YEAR - installDay);
  return Math.round((annual * remainingDays) / DAYS_PER_CROP_YEAR);
}

/**
 * Annual cash upkeep versus capacity-only saving for the active automation
 * fleet. Purpose: make the profile's economics explicit in status/observation
 * instead of letting an agent assume saved hours are a cash credit. Owner:
 * automation assets; Sync: maintenance comes from the profiles and the residual
 * labour from the same rate the Night labour charge posts.
 */
export interface AutomationEconomics {
  readonly annualMaintenanceCents: number;
  readonly annualLabourUpkeepCents: number;
  readonly annualCashUpkeepCents: number;
  readonly annualCapacitySavedHours: number;
  readonly cashCreditForSavedHoursCents: 0;
  /** Condition points an active asset loses per executed Night. */
  readonly conditionWearPerNight: number;
  /** Executed Nights a full 100-point asset lasts before a full-condition repair. */
  readonly nightsToFullWear: number;
  /** Annualised wear-driven repair bill for the active fleet. */
  readonly annualWearRepairCents: number;
  /** Maintenance plus wear-driven repairs: real annual service cash. */
  readonly annualServiceCostCents: number;
  readonly note: string;
}

export function automationEconomicsForState(
  state: FarmState,
): AutomationEconomics {
  const installed = state.extendedSystems?.automationAssets?.assets ?? [];
  const annualMaintenanceCents = installed.reduce(
    (total, asset) =>
      total +
      (AUTOMATION_ASSET_PROFILES[asset.kind]?.annualMaintenanceCents ?? 0),
    0,
  );
  const labour = automationLabourHoursForState(state);
  const annualLabourUpkeepCents = Math.round(
    labour.hoursStillRequiredPerDay *
      DIRECT_LABOUR_CENTS_PER_HOUR *
      DAYS_PER_CROP_YEAR,
  );
  // Only a bound, serviced, powered asset executes and therefore wears; a full
  // year of nightly work burns one 100-point repair cycle priced at the
  // asset's annual maintenance fee.
  const active = activeAutomationAssetsForState(state);
  const annualWearRepairCents = active.reduce(
    (total, asset) =>
      total +
      Math.round(
        ((AUTOMATION_CONDITION_WEAR_PER_NIGHT * DAYS_PER_CROP_YEAR) / 100) *
          (AUTOMATION_ASSET_PROFILES[asset.kind]?.annualMaintenanceCents ?? 0),
      ),
    0,
  );
  return {
    annualMaintenanceCents,
    annualLabourUpkeepCents,
    annualCashUpkeepCents: annualMaintenanceCents + annualLabourUpkeepCents,
    annualCapacitySavedHours:
      Math.round(labour.hoursSavedPerDay * DAYS_PER_CROP_YEAR * 100) / 100,
    cashCreditForSavedHoursCents: 0,
    conditionWearPerNight: AUTOMATION_CONDITION_WEAR_PER_NIGHT,
    nightsToFullWear: Math.round(100 / AUTOMATION_CONDITION_WEAR_PER_NIGHT),
    annualWearRepairCents,
    annualServiceCostCents: annualMaintenanceCents + annualWearRepairCents,
    note: `Saved automation hours are a capacity effect only (they shrink the scheduler overhead reserve); they are not posted as a cash credit. Annual maintenance (${annualMaintenanceCents}c) plus wear-driven repairs (${annualWearRepairCents}c at ${AUTOMATION_CONDITION_WEAR_PER_NIGHT.toFixed(2)} condition/Night) and still-required labour are real cash upkeep.`,
  };
}

/**
 * Posts the year-boundary annual maintenance charge once per installed asset, guarded
 * by a per-asset year stamp; `service_automation` stays the pro-rated repair.
 */
export function chargeAutomationAnnualMaintenance(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  // The per-asset year stamp is the idempotency, not a day-1 gate: a run that
  // starts mid-year (or restores past the boundary) still charges the annual
  // upkeep at its first Night, and an asset pays only after its install year.
  const due = assets.filter(
    (asset) =>
      asset.lastMaintenanceYearIndex !== clock.yearIndex &&
      (asset.installedYearIndex < clock.yearIndex ||
        (asset.installedYearIndex === clock.yearIndex &&
          asset.installedDay <= clock.day)),
  );
  if (due.length === 0) return state;
  // Pro-rate an asset bought mid-year by the days remaining after its install
  // day; a day-1 asset pays the full year (GAT-13).
  const assetChargeCents = (asset: AutomationAssetState): number => {
    const annual =
      AUTOMATION_ASSET_PROFILES[asset.kind]?.annualMaintenanceCents ?? 0;
    if (asset.installedYearIndex !== clock.yearIndex) return annual;
    return firstYearMaintenanceCents(asset.kind, asset.installedDay);
  };
  const totalCents = due.reduce(
    (total, asset) => total + assetChargeCents(asset),
    0,
  );
  const ledger =
    totalCents > 0
      ? postLedgerEntry(state.ledger, clock, 'Automation annual maintenance', [
          {
            accountId: 'utilities',
            direction: 'debit',
            amountCents: totalCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: totalCents },
        ])
      : state.ledger;
  const stamped = assets.map((asset) =>
    due.some((item) => item.id === asset.id)
      ? { ...asset, lastMaintenanceYearIndex: clock.yearIndex }
      : asset,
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
      automationAssets: { assets: stamped },
    },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-AUTOMATION-MAINTENANCE-${clock.yearIndex}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'AUTOMATION_MAINTENANCE',
        message: `Annual maintenance charged for ${due.length} automation asset(s): ${totalCents}c`,
      },
    ],
  };
}

/**
 * Repairs an installed asset to full condition, charging only for the condition
 * restored; an asset already at full condition is refused.
 */
export function serviceAutomationAsset(
  state: FarmState,
  assetId: string,
  clock: SimClock,
): AutomationResult {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  const index = assets.findIndex((candidate) => candidate.id === assetId);
  const asset = assets[index];
  if (asset === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const condition = Math.max(0, Math.min(100, asset.conditionPct));
  if (condition >= 100) return { ok: false, code: 'NO_REPAIR_NEEDED' };
  const profile = AUTOMATION_ASSET_PROFILES[asset.kind];
  const costCents = automationRepairCostCents(profile, condition);
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger =
    costCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Automation service: ${asset.kind}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        )
      : state.ledger;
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

// @lat: [[precision-agronomy#Precision agronomy#Reachability and shared authorities]]
export function sellAutomationAsset(
  state: FarmState,
  assetId: string,
  clock: SimClock,
): AutomationResult {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  const asset = assets.find((candidate) => candidate.id === assetId);
  if (asset === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const profile = AUTOMATION_ASSET_PROFILES[asset.kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const condition = Math.max(0, Math.min(100, asset.conditionPct));
  const proceedsCents = Math.round((profile.capitalCents * condition) / 100);
  // A worn-out (0%) asset has no resale residual, so it cannot be liquidated:
  // refusing keeps a stranded `equipment` basis out of the ledger.
  if (proceedsCents <= 0) return { ok: false, code: 'PRECONDITION_FAILED' };
  // Resale retires the full capital basis: cash takes the condition-scaled
  // proceeds and the un-depreciated remainder is booked as an equipment
  // disposal loss, so a below-100% sale still clears `equipment`.
  const ledger =
    profile.capitalCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Automation sale: ${profile.label}`,
          [
            ...(proceedsCents > 0
              ? [
                  {
                    accountId: 'cash',
                    direction: 'debit' as const,
                    amountCents: proceedsCents,
                  },
                ]
              : []),
            ...(profile.capitalCents - proceedsCents > 0
              ? [
                  {
                    accountId: 'equipment_disposal_loss',
                    direction: 'debit' as const,
                    amountCents: profile.capitalCents - proceedsCents,
                  },
                ]
              : []),
            {
              accountId: 'equipment',
              direction: 'credit',
              amountCents: profile.capitalCents,
            },
          ],
        )
      : state.ledger;
  const remaining = assets.filter((candidate) => candidate.id !== assetId);
  const { automationAssets: _soldAssets, ...withoutAssets } = {
    ...state.extendedSystems,
  };
  // Selling one automatic-transfer generator removes only THAT asset's
  // contribution. Clearing the whole power record also erased capacity from
  // any other installed generator asset, leaving the farm with no backup
  // power after a single sale. Rebuild from the remaining sources, keeping
  // the outage/export history on the power seam.
  const clearedPower =
    asset.kind === 'generator_auto_transfer' &&
    state.extendedSystems?.power !== undefined
      ? (() => {
          const otherAutomation = remaining.filter(
            (candidate) => candidate.kind === 'generator_auto_transfer',
          );
          const infrastructureGenerators = (
            state.extendedSystems?.infrastructure?.assets ?? []
          ).filter((candidate) => candidate.kind === 'generator');
          const transferKw = otherAutomation.reduce(
            (sum, candidate) =>
              sum +
              (AUTOMATION_ASSET_PROFILES[candidate.kind]?.generationKw ?? 0),
            0,
          );
          const transferFuel = otherAutomation.reduce(
            (sum, candidate) =>
              sum +
              (AUTOMATION_ASSET_PROFILES[candidate.kind]?.fuelReserveL ?? 0),
            0,
          );
          const infraKw =
            infrastructureGenerators.length * GENERATOR_REGISTRATION_KW;
          const infraFuel =
            infrastructureGenerators.length * GENERATOR_REGISTRATION_FUEL_L;
          const { autoTransferSource: _priorTransferSource, ...priorPower } =
            state.extendedSystems.power;
          return {
            ...priorPower,
            generatorKw: transferKw + infraKw,
            generatorFuelL: transferFuel + infraFuel,
            // MEX-06: the transfer switch is its own asset. Selling the only
            // generator_auto_transfer must clear automatic transfer even when
            // an infrastructure generator (registered grantAutoTransfer:false)
            // remains; only a surviving transfer switch keeps the capability.
            autoTransfer: otherAutomation.length > 0,
          };
        })()
      : undefined;
  const nextExtended =
    remaining.length > 0
      ? {
          ...withoutAssets,
          ...(clearedPower === undefined ? {} : { power: clearedPower }),
          automationAssets: { assets: remaining },
        }
      : {
          ...withoutAssets,
          ...(clearedPower === undefined ? {} : { power: clearedPower }),
        };
  return {
    ok: true,
    costCents: proceedsCents,
    state: applyPowerAvailabilityBucket({
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: nextExtended,
    }),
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
        serviceCostCents: automationRepairCostCents(
          AUTOMATION_ASSET_PROFILES[asset.kind],
          asset.conditionPct,
        ),
        enablingTool: 'service_automation',
        serviceDueDay:
          day +
          Math.ceil(
            Math.max(
              0,
              asset.conditionPct - AUTOMATION_SERVICE_DUE_CONDITION_PCT,
            ) / automationWearPerNight(asset.kind),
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
  readonly enablingTool: 'service_automation';
  readonly assetId: string;
  readonly conditionPct: number;
}

/** How an installed automation asset acts on its Night tick. */
export type AutomationAssetEffect = 'night_effect' | 'notice_only';

/**
 * Published effect class per automation asset kind: `night_effect` rows mutate state
 * in `applyAutomationEffect`, `notice_only` rows return the input unchanged.
 */
export const AUTOMATION_ASSET_EFFECTS: Readonly<
  Record<AutomationAssetKind, AutomationAssetEffect>
> = {
  auto_feeder: 'night_effect',
  robotic_milker: 'night_effect',
  auto_scraper: 'night_effect',
  ventilation_controller: 'night_effect',
  irrigation_controller: 'night_effect',
  grain_dryer_controller: 'night_effect',
  egg_collector: 'night_effect',
  generator_auto_transfer: 'notice_only',
  security_camera: 'notice_only',
};

/** One engine Night rule and the installed asset kinds that can execute it. */
export interface AutomationRuleAsset {
  /** Rule kind from the asset profiles; must be in AUTOMATION_RULE_KINDS. */
  readonly ruleKind: string;
  readonly assetKinds: readonly AutomationAssetKind[];
  readonly effects: readonly AutomationAssetEffect[];
}

/**
 * The engine's automation rule assets, read-only: each rule kind from the profiles
 * with exactly the asset kinds that execute it.
 */
export function automationRuleAssets(): readonly AutomationRuleAsset[] {
  const ruleKinds = [
    ...new Set(
      AUTOMATION_ASSET_KINDS.map(
        (kind) => AUTOMATION_ASSET_PROFILES[kind].ruleKind,
      ),
    ),
  ].sort();
  return ruleKinds.map((ruleKind) => {
    const assetKinds = AUTOMATION_ASSET_KINDS.filter(
      (kind) => AUTOMATION_ASSET_PROFILES[kind].ruleKind === ruleKind,
    );
    return {
      ruleKind,
      assetKinds,
      effects: assetKinds.map((kind) => AUTOMATION_ASSET_EFFECTS[kind]),
    };
  });
}

/**
 * Exchange verbs the engine implements for automation and sensing hardware; the UI
 * may offer a control only when the seam exists.
 */
export const AUTOMATION_EXCHANGE_CAPABILITIES = {
  automationAssetResale: true,
  automationAssetReassignment: false,
  sensorResale: false,
  sensorReassignment: false,
} as const;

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
          message: `Automation asset ${asset.assetId} (${asset.kind}) is worn out; service_automation restores it for ${asset.serviceCostCents} cents`,
          enablingTool: 'service_automation',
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
