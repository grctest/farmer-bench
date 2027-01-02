/**
 * Farm security controls, patrols and theft deterrence.
 *
 * Controls are optional and bounded. The theft payment path multiplies its
 * realized loss by `theftDeterrenceFactor`, so controls and fresh patrols have
 * real economic value rather than a read-only indicator.
 */
import eventsCatalog from '../catalog/data/events/events.json' with {
  type: 'json',
};
import { nextSequenceAfter, uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import { installedSecurityCameras } from './automation-assets.ts';
import type { SimClock } from './clock.ts';
import { eventLossCents } from './events-breadth.ts';
import {
  type InfrastructureAssetKind,
  infrastructureKindFactor,
} from './infrastructure-assets.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { powerAvailable } from './power-system.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[land-water#Land, leases, and water#Farm security]]
/** Published security controls with provisional coverage and upkeep bands. */
export const SECURITY_CONTROLS = {
  lighting: {
    label: 'Yard and entrance lighting',
    costCents: 6_500,
    coverage: 0.2,
    powerRequired: true,
    persistenceDays: 365,
  },
  alarm: {
    label: 'Perimeter alarm',
    costCents: 8_500,
    coverage: 0.28,
    powerRequired: true,
    persistenceDays: 365,
  },
  lock: {
    label: 'Improved locks and latches',
    costCents: 4_000,
    coverage: 0.12,
    powerRequired: false,
    persistenceDays: 365,
  },
  gps_tracker: {
    label: 'Machine GPS tracker',
    costCents: 7_000,
    coverage: 0.22,
    powerRequired: false,
    persistenceDays: 365,
  },
} as const;

/** One security control id. */
export type SecurityControlId = keyof typeof SECURITY_CONTROLS;

/** Published security control ids in catalog order. */
export const SECURITY_CONTROL_IDS: readonly SecurityControlId[] = Object.keys(
  SECURITY_CONTROLS,
) as SecurityControlId[];

/** Upper bound on retained security controls. */
export const MAX_SECURITY_CONTROLS = 12;

/** Upper bound on retained alarm events. */
export const MAX_SECURITY_ALARMS = 12;

/** Base loss share when a serviced, powered camera is installed. */
export const CAMERA_LOSS_SHARE = 0.25;

/** Cost of one patrol or alarm investigation. */
export const PATROL_COST_CENTS = 1_200;
export const INVESTIGATION_COST_CENTS = 800;

/**
 * Published reference theft exposure before magnitude scaling. Purpose: the
 * theft settlement must price the same exposure the realism catalog publishes
 * (`catalog/data/realism/events.json#event_theft_exposure_cents`). Owner:
 * farm-security. Sync: `theftNight` passes this into `eventLossCents`. The
 * exposure is sized so an installed control's expected annual saving can beat
 * its one-off price inside a 365-day horizon.
 */
export const THEFT_EXPOSURE_CENTS = 2_000_000;

/**
 * Published annual probability that a theft year occurs. Purpose: the status
 * view's expected-loss and payback arithmetic must price the same frequency
 * the event catalog uses (`catalog/data/events/events.json#theft`). Owner:
 * farm-security. Sync: read from the catalog row at module load.
 */
export const THEFT_ANNUAL_PROBABILITY = (() => {
  const row = eventsCatalog.events.find((event) => event.id === 'theft');
  return row === undefined ? 0 : row.annual_probability;
})();

/**
 * Ceiling on combined control coverage at one site. Purpose: distinct controls
 * must not multiply the deterrence share past a published bound; coverage adds
 * up and then stops at this cap, so retail purchases can never reach the 0.05
 * clamp. Owner: farm-security. Sync: `theftDeterrenceBreakdown` clamps the
 * summed `coverage × condition` terms at this value.
 */
export const MAX_CONTROL_COVERAGE = 0.6;

/**
 * Realized-loss uplift per uninvestigated alarm at the theft site. Purpose:
 * answering alarms with paid investigations must measurably lower theft loss,
 * not only clear an alert. Owner: farm-security. Sync:
 * `theftDeterrenceBreakdown` multiplies `1 + this * openAlarms`.
 */
export const OPEN_ALARM_UPLIFT = 0.25;

/**
 * Nightly condition wear for installed security controls (same annual cadence
 * as automation assets: 100 points over 365 Nights). Purpose: the condition term
 * in deterrence must decay like a real asset. Owner: farm-security. Sync:
 * `wearSecurityControlsNight` subtracts this from `conditionPct`.
 */
export const SECURITY_CONDITION_WEAR_PER_NIGHT = 100 / 365;

/**
 * Published realized-loss uplift when a perimeter asset is degraded or
 * failed. Purpose: a broken fence or gate must cost the agent something in the
 * theft path, not only emit a notice. Owner: farm-security. Sync: multipliers
 * apply to the condition-derived `infrastructureKindFactor`, so a healthy
 * asset adds nothing and repair restores the legacy deterrence.
 */
export const THEFT_UPLIFT_BY_ASSET: Readonly<
  Partial<Record<InfrastructureAssetKind, number>>
> = { fence: 0.35, gate: 0.2 };

/**
 * Published theft deterrence from a healthy perimeter asset. Purpose: a
 * maintained fence or gate must be worth its registration rather than being a
 * pure liability; owner: farm-security. Sync: the share scales with the
 * condition-derived `infrastructureKindFactor`, so a failed asset loses it and
 * the failed-asset exposure uplift (`THEFT_UPLIFT_BY_ASSET`) applies instead.
 */
export const THEFT_DETERRENCE_BY_ASSET: Readonly<
  Partial<Record<InfrastructureAssetKind, number>>
> = { fence: 0.3, gate: 0.2 };

/**
 * Realized-loss share from healthy perimeter assets. Purpose: one published
 * deterrence term for `theftDeterrenceBreakdown` so a fence or gate's theft
 * benefit is observable and priced (a healthy fence earns 0.3 and a healthy
 * gate 0.2, so a gate's registration is no longer a pure liability). Owner:
 * farm-security. Sync: 1 with no asset; bounded in [0.05, 1];
 * `theftExposureFactor` still multiplies on top for failures.
 */
export function theftDeterrenceFromAssets(state: FarmState): number {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const factor = (
    Object.keys(THEFT_DETERRENCE_BY_ASSET) as InfrastructureAssetKind[]
  ).reduce((total, kind) => {
    const deterrence = THEFT_DETERRENCE_BY_ASSET[kind] ?? 0;
    if (deterrence === 0) return total;
    // No asset of that kind means no deterrence: only a present, healthy
    // perimeter asset earns the share.
    if (!assets.some((asset) => asset.kind === kind)) return total;
    return total * (1 - deterrence * infrastructureKindFactor(state, kind));
  }, 1);
  return Math.round(Math.max(0.05, Math.min(1, factor)) * 1000) / 1000;
}

/**
 * Realized theft uplift from one perimeter asset kind. Purpose: the gate card
 * must show the same contribution the exposure factor applies instead of
 * re-deriving it from condition. Owner: farm-security. Sync:
 * `theftExposureFactor` multiplies `1 + this` for every published kind.
 */
export function theftUpliftForKind(
  state: FarmState,
  kind: InfrastructureAssetKind,
): number {
  const uplift = THEFT_UPLIFT_BY_ASSET[kind] ?? 0;
  if (uplift === 0) return 0;
  return uplift * (1 - infrastructureKindFactor(state, kind));
}

/**
 * Realized-loss multiplier from failed fence/gate infrastructure. Purpose:
 * one shared read for `theftDeterrenceFactor` and status/alerts so the theft
 * consequence and its disclosure cannot disagree. Owner: farm-security. Sync:
 * capped at 2x so many broken assets cannot mint unbounded loss.
 */
export function theftExposureFactor(state: FarmState): number {
  const factor = (
    Object.keys(THEFT_UPLIFT_BY_ASSET) as InfrastructureAssetKind[]
  ).reduce((total, kind) => total * (1 + theftUpliftForKind(state, kind)), 1);
  return Math.round(Math.min(2, factor) * 1000) / 1000;
}

/** Failed perimeter assets that raise realized theft loss. */
export function failedPerimeterAssetIds(state: FarmState): readonly string[] {
  return (state.extendedSystems?.infrastructure?.assets ?? [])
    .filter(
      (asset) =>
        asset.failed === true &&
        (asset.kind === 'fence' || asset.kind === 'gate'),
    )
    .map((asset) => asset.id);
}

/** True when a string names a published security control. */
export function isSecurityControlId(value: string): value is SecurityControlId {
  return Object.hasOwn(SECURITY_CONTROLS, value);
}

export function isValidSecuritySite(state: FarmState, siteId: string): boolean {
  if (siteId.trim().length === 0) return false;
  if (siteId === 'yard') return true;
  return (
    state.structures.some((structure) => structure.id === siteId) ||
    state.fields.some((field) => field.id === siteId) ||
    (state.land?.parcels ?? []).some((parcel) => parcel.parcelId === siteId)
  );
}

/**
 * Deterministic site a theft event strikes. Purpose: theft must respect the
 * site scope of controls and patrols instead of being farm-wide. Owner:
 * farm-security. Sync: installed control sites are the candidate targets (the
 * yard when no control exists), chosen by a seeded draw per crop year.
 */
export function theftSiteId(
  state: FarmState,
  seed: string,
  yearIndex: number,
): string {
  const controlSites = [
    ...new Set(
      (state.extendedSystems?.security?.controls ?? []).map(
        (control) => control.siteId,
      ),
    ),
  ].sort();
  const candidates = controlSites.length > 0 ? controlSites : ['yard'];
  const draw = uniform(seed, 'events', yearIndex, 'theft-site', 0);
  const index = Math.min(
    candidates.length - 1,
    Math.floor(draw * candidates.length),
  );
  return candidates[index] ?? 'yard';
}

/** One bounded installed control at a farm site. */
export interface SecurityControlRecord {
  readonly id: string;
  readonly siteId: string;
  readonly controlId: SecurityControlId;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly conditionPct: number;
}

/** One bounded alarm event. */
export interface SecurityAlarmRecord {
  readonly id: string;
  readonly siteId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly investigated: boolean;
}

/** Dated patrol stamp for one farm site. */
export interface SecurityPatrolStamp {
  readonly yearIndex: number;
  readonly day: number;
}

/** Optional farm-level security state. */
export interface SecurityState {
  readonly controls: readonly SecurityControlRecord[];
  readonly alarms: readonly SecurityAlarmRecord[];
  readonly lastPatrolYearIndex?: number;
  readonly lastPatrolDay?: number;
  readonly patrols?: Readonly<Record<string, SecurityPatrolStamp>>;
  readonly alarmSequence?: number;
}

/** Augmentation: security state is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly security?: SecurityState;
  }
}

/** Result of a security action. */
export type SecurityResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | { readonly ok: false; readonly code: string };

/** Posts a cost to the repairs account and returns the updated state. */
function paySecurity(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
): FarmState {
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId: 'repairs', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Drops controls whose persistence window has elapsed. */
function pruneExpiredControls(
  controls: readonly SecurityControlRecord[],
  clock: SimClock,
): readonly SecurityControlRecord[] {
  return controls.filter((control) => {
    const profile = SECURITY_CONTROLS[control.controlId];
    if (profile === undefined) return false;
    const elapsed =
      (clock.yearIndex - control.installedYearIndex) * 365 +
      clock.day -
      control.installedDay;
    return elapsed <= profile.persistenceDays;
  });
}

/** Buys and installs one security control at a site. */
export function installSecurityControl(
  state: FarmState,
  siteId: string,
  controlId: SecurityControlId,
  clock: SimClock,
): SecurityResult {
  const profile = SECURITY_CONTROLS[controlId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  if (!isValidSecuritySite(state, siteId)) {
    return { ok: false, code: 'UNKNOWN_SITE' };
  }
  if (profile.powerRequired && !powerAvailable(state)) {
    return { ok: false, code: 'POWER_UNAVAILABLE' };
  }
  const controls = pruneExpiredControls(
    state.extendedSystems?.security?.controls ?? [],
    clock,
  );
  if (controls.some((c) => c.siteId === siteId && c.controlId === controlId)) {
    return { ok: false, code: 'DUPLICATE_CONTROL' };
  }
  if (controls.length >= MAX_SECURITY_CONTROLS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const id = uniqueNoticeId(`SEC-${siteId}-${controlId}`, controls);
  const record: SecurityControlRecord = {
    id,
    siteId,
    controlId,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    conditionPct: 100,
  };
  const paid = paySecurity(
    state,
    clock,
    profile.costCents,
    `Security control: ${profile.label} at ${siteId}`,
  );
  return {
    ok: true,
    state: {
      ...paid,
      extendedSystems: {
        ...paid.extendedSystems,
        security: {
          controls: [...controls, record],
          alarms: state.extendedSystems?.security?.alarms ?? [],
          ...(state.extendedSystems?.security?.lastPatrolYearIndex === undefined
            ? {}
            : {
                lastPatrolYearIndex:
                  state.extendedSystems.security.lastPatrolYearIndex,
              }),
          ...(state.extendedSystems?.security?.lastPatrolDay === undefined
            ? {}
            : { lastPatrolDay: state.extendedSystems.security.lastPatrolDay }),
          ...(state.extendedSystems?.security?.patrols === undefined
            ? {}
            : { patrols: state.extendedSystems.security.patrols }),
          ...(state.extendedSystems?.security?.alarmSequence === undefined
            ? {}
            : { alarmSequence: state.extendedSystems.security.alarmSequence }),
        },
      },
    },
    data: { id, costCents: profile.costCents },
  };
}

/** Runs one paid patrol, refreshing the deterrence clock. */
export function runSecurityPatrol(
  state: FarmState,
  siteId: string,
  clock: SimClock,
): SecurityResult {
  if (!isValidSecuritySite(state, siteId)) {
    return { ok: false, code: 'UNKNOWN_SITE' };
  }
  if (state.finance.cashCents < PATROL_COST_CENTS) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const security = state.extendedSystems?.security;
  const id = `PATROL-${siteId}-${clock.yearIndex}-${clock.day}`;
  const paid = paySecurity(
    state,
    clock,
    PATROL_COST_CENTS,
    `Security patrol: ${siteId}`,
  );
  return {
    ok: true,
    state: {
      ...paid,
      extendedSystems: {
        ...paid.extendedSystems,
        security: {
          controls: security?.controls ?? [],
          alarms: security?.alarms ?? [],
          lastPatrolYearIndex: clock.yearIndex,
          lastPatrolDay: clock.day,
          patrols: {
            ...(security?.patrols ?? {}),
            [siteId]: { yearIndex: clock.yearIndex, day: clock.day },
          },
          ...(security?.alarmSequence === undefined
            ? {}
            : { alarmSequence: security.alarmSequence }),
        },
      },
    },
    data: { id, costCents: PATROL_COST_CENTS },
  };
}

/** Raises one bounded alarm event. */
export function raiseSecurityAlarm(
  state: FarmState,
  siteId: string,
  clock: SimClock,
  seed: string,
): SecurityResult {
  if (!isValidSecuritySite(state, siteId)) {
    return { ok: false, code: 'UNKNOWN_SITE' };
  }
  const security = state.extendedSystems?.security;
  let alarms = security?.alarms ?? [];
  if (alarms.length >= MAX_SECURITY_ALARMS) {
    const investigatedIds = alarms
      .filter((alarm) => alarm.investigated)
      .map((alarm) => alarm.id);
    const excess = alarms.length - MAX_SECURITY_ALARMS + 1;
    if (investigatedIds.length < excess) {
      return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
    }
    const dropped = new Set(investigatedIds.slice(0, excess));
    alarms = alarms.filter((alarm) => !dropped.has(alarm.id));
  }
  const draw = uniform(
    seed,
    'events',
    clock.day,
    `alarm:${siteId}:${clock.yearIndex}`,
    0,
  );
  const sequence = nextSequenceAfter('ALARM', alarms, security?.alarmSequence);
  const id = `ALARM-${String(sequence).padStart(3, '0')}-${Math.floor(
    draw * 1_000_000,
  )}`;
  const record: SecurityAlarmRecord = {
    id,
    siteId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    investigated: false,
  };
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        security: {
          controls: security?.controls ?? [],
          alarms: [...alarms, record],
          ...(security?.lastPatrolYearIndex === undefined
            ? {}
            : { lastPatrolYearIndex: security.lastPatrolYearIndex }),
          ...(security?.lastPatrolDay === undefined
            ? {}
            : { lastPatrolDay: security.lastPatrolDay }),
          ...(security?.patrols === undefined
            ? {}
            : { patrols: security.patrols }),
          alarmSequence: sequence,
        },
      },
    },
    data: { id, costCents: 0 },
  };
}

/** Investigates one open alarm for a real labour cost. */
export function investigateSecurityAlarm(
  state: FarmState,
  alarmId: string,
  clock: SimClock,
): SecurityResult {
  const security = state.extendedSystems?.security;
  const alarms = security?.alarms ?? [];
  const index = alarms.findIndex((candidate) => candidate.id === alarmId);
  const alarm = alarms[index];
  if (alarm === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (alarm.investigated) return { ok: false, code: 'ALREADY_CONTAINED' };
  if (state.finance.cashCents < INVESTIGATION_COST_CENTS) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const next = [...alarms];
  next[index] = { ...alarm, investigated: true };
  const paid = paySecurity(
    state,
    clock,
    INVESTIGATION_COST_CENTS,
    `Alarm investigation: ${alarm.siteId}`,
  );
  return {
    ok: true,
    state: {
      ...paid,
      extendedSystems: {
        ...paid.extendedSystems,
        security: {
          controls: security?.controls ?? [],
          alarms: next,
          ...(security?.lastPatrolYearIndex === undefined
            ? {}
            : { lastPatrolYearIndex: security.lastPatrolYearIndex }),
          ...(security?.lastPatrolDay === undefined
            ? {}
            : { lastPatrolDay: security.lastPatrolDay }),
          ...(security?.patrols === undefined
            ? {}
            : { patrols: security.patrols }),
          ...(security?.alarmSequence === undefined
            ? {}
            : { alarmSequence: security.alarmSequence }),
        },
      },
    },
    data: { id: alarmId, costCents: INVESTIGATION_COST_CENTS },
  };
}

/** Applies one Night of bounded condition wear to installed controls. */
export function wearSecurityControlsNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const security = state.extendedSystems?.security;
  if (security === undefined || security.controls.length === 0) return state;
  const controls = pruneExpiredControls(security.controls, clock).map(
    (control) => ({
      ...control,
      conditionPct: Math.max(
        0,
        Math.round(
          (control.conditionPct - SECURITY_CONDITION_WEAR_PER_NIGHT) * 1000,
        ) / 1000,
      ),
    }),
  );
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      security: { ...security, controls },
    },
  };
}

/** One status-facing control projection with coverage and remaining days. */
function securityControlView(
  control: SecurityControlRecord,
  state: FarmState,
): {
  readonly id: string;
  readonly siteId: string;
  readonly controlId: SecurityControlId;
  readonly label: string;
  readonly coverage: number;
  readonly powerRequired: boolean;
  readonly powered: boolean;
  readonly persistenceDays: number;
  readonly daysRemaining: number;
  readonly conditionPct: number;
  readonly expired: boolean;
  readonly nextEnablingTool: string | null;
} {
  const profile = SECURITY_CONTROLS[control.controlId];
  const installedOrdinal =
    control.installedYearIndex * 365 + control.installedDay;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const expired =
    profile === undefined || now - installedOrdinal > profile.persistenceDays;
  return {
    id: control.id,
    siteId: control.siteId,
    controlId: control.controlId,
    label: profile?.label ?? control.controlId,
    coverage: profile?.coverage ?? 0,
    powerRequired: profile?.powerRequired ?? false,
    powered: profile?.powerRequired !== true || powerAvailable(state),
    persistenceDays: profile?.persistenceDays ?? 0,
    daysRemaining:
      profile === undefined
        ? 0
        : Math.max(0, profile.persistenceDays - (now - installedOrdinal)),
    conditionPct: control.conditionPct,
    expired,
    nextEnablingTool: expired ? 'install_security_control' : null,
  };
}

/**
 * Per-factor terms behind the published theft deterrence multiplier. Purpose:
 * the Security desk and status tool report the same arithmetic the theft-night
 * path applies, so a 1.25x factor is never a mystery multiplier.
 */
export interface TheftDeterrenceBreakdown {
  /** Loss share from serviced, bound cameras (CAMERA_LOSS_SHARE, or 1 with none). */
  readonly cameraShare: number;
  /** Combined loss share from installed, powered, serviced controls. */
  readonly controlShare: number;
  /** Loss share from a fresh patrol (0.9 when fresh, else 1). */
  readonly patrolShare: number;
  /** Realized-loss uplift from open (uninvestigated) alarms at the site. */
  readonly alarmShare: number;
  /** Perimeter exposure multiplier from failed or missing assets. */
  readonly exposureShare: number;
  /** Realized-loss share from healthy perimeter assets (fence deterrence). */
  readonly fenceShare: number;
  /** Product of every share before the 0.05..1 clamp. */
  readonly rawFactor: number;
  /** Published factor after clamping and the 3-decimal rounding. */
  readonly factor: number;
  /** True when the published factor hit the 0.05 floor. */
  readonly floorApplied: boolean;
}

// @lat: [[finance-night#Night finance internals#Transfers and compliance]]
/** Multiplicative realized-loss shares from cameras, controls, patrol, open
 * alarms and exposure. An explicit site credits only that site's controls,
 * patrol and alarms; without one the legacy farm-wide behaviour is kept. */
export function theftDeterrenceBreakdown(
  state: FarmState,
  siteId?: string,
): TheftDeterrenceBreakdown {
  const cameraShare =
    installedSecurityCameras(state) > 0 ? CAMERA_LOSS_SHARE : 1;
  const security = state.extendedSystems?.security;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  let controlCoverage = 0;
  for (const control of security?.controls ?? []) {
    if (siteId !== undefined && control.siteId !== siteId) continue;
    const profile = SECURITY_CONTROLS[control.controlId];
    const elapsed =
      (state.clock.yearIndex - control.installedYearIndex) * 365 +
      state.clock.day -
      control.installedDay;
    if (
      profile === undefined ||
      elapsed < 0 ||
      elapsed > profile.persistenceDays ||
      control.conditionPct <= 0
    ) {
      continue;
    }
    if (profile.powerRequired && !powerAvailable(state)) continue;
    controlCoverage += profile.coverage * (control.conditionPct / 100);
  }
  const controlShare =
    Math.round((1 - Math.min(MAX_CONTROL_COVERAGE, controlCoverage)) * 1000) /
    1000;
  const openAlarms = (security?.alarms ?? []).filter(
    (alarm) =>
      !alarm.investigated && (siteId === undefined || alarm.siteId === siteId),
  );
  const alarmShare =
    Math.round((1 + OPEN_ALARM_UPLIFT * openAlarms.length) * 1000) / 1000;
  const patrolFresh = (stamp: SecurityPatrolStamp | undefined): boolean => {
    if (stamp === undefined) return false;
    const sincePatrol = now - (stamp.yearIndex * 365 + stamp.day);
    return sincePatrol >= 0 && sincePatrol <= 7;
  };
  const patrolStamp =
    siteId !== undefined
      ? security?.patrols?.[siteId]
      : security?.lastPatrolYearIndex === undefined ||
          security.lastPatrolDay === undefined
        ? undefined
        : {
            yearIndex: security.lastPatrolYearIndex,
            day: security.lastPatrolDay,
          };
  const patrolShare = patrolFresh(patrolStamp) ? 0.9 : 1;
  const exposureShare = theftExposureFactor(state);
  const fenceShare = theftDeterrenceFromAssets(state);
  const rawFactor =
    Math.round(
      cameraShare *
        controlShare *
        patrolShare *
        alarmShare *
        exposureShare *
        fenceShare *
        1000,
    ) / 1000;
  const clamped = Math.max(0.05, Math.min(1, rawFactor));
  return {
    cameraShare,
    controlShare,
    patrolShare,
    alarmShare,
    exposureShare,
    fenceShare,
    rawFactor,
    factor: clamped,
    floorApplied: rawFactor < 0.05,
  };
}

/** Multiplicative realized-loss share from cameras, controls and patrols. */
export function theftDeterrenceFactor(
  state: FarmState,
  siteId?: string,
): number {
  return theftDeterrenceBreakdown(state, siteId).factor;
}

/** Status-facing view of installed controls, camera wear and patrol cover.
 * A site narrows controls, patrol recency, alarms and economics to that site;
 * omitting it keeps the farm-wide legacy view. */
export function securityStatusView(
  state: FarmState,
  siteId?: string,
): {
  readonly controls: readonly ReturnType<typeof securityControlView>[];
  readonly alarms: readonly SecurityAlarmRecord[];
  readonly openAlarms: number;
  readonly theftDeterrenceFactor: number;
  readonly theftDeterrenceFactors: TheftDeterrenceBreakdown;
  readonly theftExposureFactor: number;
  readonly failedPerimeterAssetIds: readonly string[];
  readonly powered: boolean;
  readonly patrolDaysRemaining: number;
  readonly expectedTheftLossCentsPerYear: number;
  readonly expectedLossAvoidedCentsPerYear: number;
  readonly installedControlCostCents: number;
  readonly paybackYears: number | null;
  readonly nextEnablingTool: string | null;
  readonly securityCameras: readonly {
    readonly id: string;
    readonly conditionPct: number;
    readonly powered: boolean;
  }[];
} {
  const security = state.extendedSystems?.security;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const siteStamp = security?.patrols?.[siteId ?? ''];
  const patrolStamp =
    siteId !== undefined
      ? siteStamp === undefined
        ? undefined
        : siteStamp.yearIndex * 365 + siteStamp.day
      : security?.lastPatrolYearIndex !== undefined &&
          security.lastPatrolDay !== undefined
        ? security.lastPatrolYearIndex * 365 + security.lastPatrolDay
        : undefined;
  const scopedControls = (security?.controls ?? []).filter(
    (control) => siteId === undefined || control.siteId === siteId,
  );
  const expectedTheftLossCentsPerYear = Math.round(
    eventLossCents({
      eventId: 'theft',
      severity: 'low',
      exposureCents: THEFT_EXPOSURE_CENTS,
    }) * THEFT_ANNUAL_PROBABILITY,
  );
  const factor = theftDeterrenceFactor(state, siteId);
  const expectedLossAvoidedCentsPerYear = Math.round(
    expectedTheftLossCentsPerYear * (1 - factor),
  );
  const installedControlCostCents = scopedControls.reduce(
    (total, control) =>
      total + (SECURITY_CONTROLS[control.controlId]?.costCents ?? 0),
    0,
  );
  const controlViews = scopedControls.map((control) =>
    securityControlView(control, state),
  );
  const alerts = securityAlerts(state);
  const nextEnablingTool =
    alerts[0]?.enablingTool ??
    (controlViews.some((view) => view.expired)
      ? 'install_security_control'
      : null);
  return {
    controls: controlViews,
    alarms: security?.alarms ?? [],
    openAlarms: alerts.length,
    theftDeterrenceFactor: factor,
    theftDeterrenceFactors: theftDeterrenceBreakdown(state, siteId),
    theftExposureFactor: theftExposureFactor(state),
    failedPerimeterAssetIds: failedPerimeterAssetIds(state),
    powered: powerAvailable(state),
    patrolDaysRemaining:
      patrolStamp === undefined ? 0 : Math.max(0, 7 - (now - patrolStamp)),
    expectedTheftLossCentsPerYear,
    expectedLossAvoidedCentsPerYear,
    installedControlCostCents,
    paybackYears:
      expectedLossAvoidedCentsPerYear > 0
        ? Math.round(
            (installedControlCostCents / expectedLossAvoidedCentsPerYear) * 10,
          ) / 10
        : null,
    nextEnablingTool,
    securityCameras: (state.extendedSystems?.automationAssets?.assets ?? [])
      .filter((asset) => asset.kind === 'security_camera')
      .map((asset) => ({
        id: asset.id,
        conditionPct: asset.conditionPct,
        powered: powerAvailable(state),
      })),
  };
}

/** Uninvestigated alarms needing attention. */
export function securityAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires: string;
  readonly enablingTool: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    requires: string;
    enablingTool: string;
  }[] = (state.extendedSystems?.security?.alarms ?? [])
    .filter((alarm) => !alarm.investigated)
    .map((alarm) => ({
      id: `security:${alarm.id}`,
      kind: 'event' as const,
      message: `Uninvestigated alarm at ${alarm.siteId}; call investigate_security_alarm`,
      severity: 'high' as const,
      requires: 'investigate_security_alarm to clear the alarm',
      enablingTool: 'investigate_security_alarm',
    }));
  const failedAssetIds = failedPerimeterAssetIds(state);
  if (failedAssetIds.length > 0) {
    alerts.push({
      id: 'security:perimeter-asset-failed',
      kind: 'event',
      message: `Failed perimeter assets ${failedAssetIds.join(', ')} raise theft exposure; use repair_infrastructure_asset`,
      severity: 'medium',
      requires: 'repair_infrastructure_asset for each failed asset',
      enablingTool: 'repair_infrastructure_asset',
    });
  }
  return alerts;
}
