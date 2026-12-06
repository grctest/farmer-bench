/**
 * Purchased automation assets (capital layer).
 *
 * Standing Night rules are free intents; an installed asset is the priced
 * equipment that turns an intent into reliable execution. Eligibility is a
 * scale gate, so a small operation cannot buy automation it could not justify.
 */
import { nextSequenceAfter, uniqueNoticeId } from '../core/ids.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  type AutomationAssetKind,
} from './automation-profiles.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  applyPowerAvailabilityBucket,
  installGenerator,
  powerAvailable,
} from './power-system.ts';
import type { FarmState } from './state/types.ts';

export {
  AUTOMATION_ASSET_KINDS,
  AUTOMATION_ASSET_PROFILES,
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
 * Enterprise scale available for an asset's scale basis.
 *
 * Purpose: one authoritative scale calculation for purchases and readouts; an
 * optional filter narrows it to the enterprise an asset actually serves.
 * Owner: automation assets. Sync: head/acres units and non-negative floors must
 * match `AutomationAssetProfile.minScale`; callers never supply a scale value.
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
            field.pivotUniformityPct !== undefined,
        }
      : {}),
    ...(linkedId === undefined ? {} : { onlyId: linkedId }),
  });
}

/** Result of an automation purchase. */
export type AutomationResult =
  | { readonly ok: true; readonly state: FarmState; readonly costCents: number }
  | { readonly ok: false; readonly code: string };

// @lat: [[scheduler#Capital automation]]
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
  // A second unit of the same kind (or a second link to the same enterprise)
  // is refused before any cash or ledger posting; the generator install is
  // likewise a one-time event, not additive capacity from a duplicate switch.
  const duplicate = assets.some(
    (asset) =>
      asset.kind === kind &&
      (linkedId === undefined || asset.linkedId === undefined
        ? true
        : asset.linkedId === linkedId),
  );
  if (duplicate) return { ok: false, code: 'ALREADY_INSTALLED' };
  if (scaleForAsset(state, kind, linkedId) < profile.minScale) {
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

/**
 * Returns a serviced asset for a rule kind, if one is installed.
 *
 * Purpose: resolves an enabled rule to the capital asset that can execute it,
 * honouring an exact `assetId` binding when the rule carries one. Owner:
 * automation assets; Sync: rule kinds and asset `ruleKind` values must agree,
 * and a worn-out asset is never returned so upkeep remains a real obligation.
 */
export function assetForRule(
  state: FarmState,
  ruleKind: string,
  targetId?: string,
  assetId?: string,
): AutomationAssetState | undefined {
  return (state.extendedSystems?.automationAssets?.assets ?? []).find(
    (asset) =>
      (assetId === undefined || asset.id === assetId) &&
      AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind === ruleKind &&
      asset.conditionPct > 0 &&
      (targetId === undefined ||
        asset.linkedId === undefined ||
        asset.linkedId === targetId),
  );
}

/**
 * Asset ids that enabled Night rules actually bind. Purpose: make the rule
 * layer authoritative — an asset with no enabled rule stays idle. Owner:
 * automation assets; Sync: legacy rules without `assetId` bind the first
 * matching serviced asset exactly as `assetForRule` does, so saved rules remain
 * valid after the explicit binding was introduced.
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

/**
 * Published labour effect of the installed automation fleet, in hours/day.
 *
 * Purpose: give `hoursSavedPerDay` and `labourHoursStillRequiredPerDay` a single
 * authoritative consumer so the advertised labour saving is real. Owner:
 * automation assets; Sync: profile fields are the source; `netHoursSaved` is
 * the hours booked back to the farm at the published direct-labour rate.
 */
export function automationLabourHoursForState(state: FarmState): {
  readonly hoursSavedPerDay: number;
  readonly hoursStillRequiredPerDay: number;
  readonly netHoursSavedPerDay: number;
  readonly assetCount: number;
} {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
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
  };
}

/**
 * Posts the year-boundary annual maintenance charge once per installed asset.
 *
 * Purpose: an unbilled asset still owes its upkeep even when nobody calls
 * `service_automation`, which remains the repair action. Owner: automation
 * assets; Sync: uses the profile fee and a per-asset year stamp so no second
 * Night in the same crop year can post the same charge.
 */
export function chargeAutomationAnnualMaintenance(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.day !== 1) return state;
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  const due = assets.filter(
    (asset) => asset.lastMaintenanceYearIndex !== clock.yearIndex,
  );
  if (due.length === 0) return state;
  const totalCents = due.reduce(
    (total, asset) =>
      total +
      (AUTOMATION_ASSET_PROFILES[asset.kind]?.annualMaintenanceCents ?? 0),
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
  if (proceedsCents <= 0) return { ok: false, code: 'PRECONDITION_FAILED' };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Automation sale: ${profile.label}`,
    [
      { accountId: 'cash', direction: 'debit', amountCents: proceedsCents },
      {
        accountId: 'equipment',
        direction: 'credit',
        amountCents: proceedsCents,
      },
    ],
  );
  const remaining = assets.filter((candidate) => candidate.id !== assetId);
  const { automationAssets: _soldAssets, ...withoutAssets } = {
    ...state.extendedSystems,
  };
  // Selling the automatic-transfer generator also removes the capacity,
  // fuel reserve and transfer switch it installed; otherwise the farm keeps
  // free backup power after cashing the asset out.
  const clearedPower =
    asset.kind === 'generator_auto_transfer' &&
    state.extendedSystems?.power !== undefined
      ? {
          ...state.extendedSystems.power,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
        }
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
  readonly enablingTool: 'service_automation';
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
