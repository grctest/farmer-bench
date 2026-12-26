/**
 * Farm security controls, patrols and theft deterrence.
 *
 * Controls are optional and bounded. The theft payment path multiplies its
 * realized loss by `theftDeterrenceFactor`, so controls and fresh patrols have
 * real economic value rather than a read-only indicator.
 */
import { nextSequenceAfter, uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import { installedSecurityCameras } from './automation-assets.ts';
import type { SimClock } from './clock.ts';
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
    costCents: 180_000,
    coverage: 0.2,
    powerRequired: true,
    persistenceDays: 365,
  },
  alarm: {
    label: 'Perimeter alarm',
    costCents: 260_000,
    coverage: 0.28,
    powerRequired: true,
    persistenceDays: 365,
  },
  lock: {
    label: 'Improved locks and latches',
    costCents: 45_000,
    coverage: 0.12,
    powerRequired: false,
    persistenceDays: 365,
  },
  gps_tracker: {
    label: 'Machine GPS tracker',
    costCents: 120_000,
    coverage: 0.22,
    powerRequired: false,
    persistenceDays: 365,
  },
} as const;

/** One security control id. */
export type SecurityControlId = keyof typeof SECURITY_CONTROLS;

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
  const controls = state.extendedSystems?.security?.controls ?? [];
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
} {
  const profile = SECURITY_CONTROLS[control.controlId];
  const installedOrdinal =
    control.installedYearIndex * 365 + control.installedDay;
  const now = state.clock.yearIndex * 365 + state.clock.day;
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
  };
}

/**
 * Per-factor terms behind the published theft deterrence multiplier. Purpose:
 * the Security desk and status tool report the same arithmetic the theft-night
 * path applies, so a 1.25x factor is never a mystery multiplier.
 */
export interface TheftDeterrenceBreakdown {
  /** Loss share from serviced cameras (CAMERA_LOSS_SHARE, or 1 with none). */
  readonly cameraShare: number;
  /** Combined loss share from installed, powered, serviced controls. */
  readonly controlShare: number;
  /** Loss share from a fresh patrol (0.9 when fresh, else 1). */
  readonly patrolShare: number;
  /** Perimeter exposure multiplier from failed or missing assets. */
  readonly exposureShare: number;
  /** Product of every share before the 0.05..1 clamp. */
  readonly rawFactor: number;
  /** Published factor after clamping and the 3-decimal rounding. */
  readonly factor: number;
  /** True when the published factor hit the 0.05 floor. */
  readonly floorApplied: boolean;
}

// @lat: [[finance-night#Night finance internals#Transfers and compliance]]
/** Multiplicative realized-loss shares from cameras, controls, patrol and exposure.
 * An explicit site only credits that site's patrol; without one the most
 * recent patrol on any site keeps the legacy farm-wide behaviour. */
export function theftDeterrenceBreakdown(
  state: FarmState,
  siteId?: string,
): TheftDeterrenceBreakdown {
  const cameraShare =
    installedSecurityCameras(state) > 0 ? CAMERA_LOSS_SHARE : 1;
  const security = state.extendedSystems?.security;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  let controlShare = 1;
  for (const control of security?.controls ?? []) {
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
    controlShare *= 1 - profile.coverage * (control.conditionPct / 100);
  }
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
  const rawFactor =
    Math.round(
      cameraShare * controlShare * patrolShare * exposureShare * 1000,
    ) / 1000;
  const clamped = Math.max(0.05, Math.min(1, rawFactor));
  return {
    cameraShare,
    controlShare,
    patrolShare,
    exposureShare,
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
 * A site narrows the patrol recency to that site; omitting it uses the latest. */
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
  return {
    controls: (security?.controls ?? []).map((control) =>
      securityControlView(control, state),
    ),
    alarms: security?.alarms ?? [],
    openAlarms: securityAlerts(state).length,
    theftDeterrenceFactor: theftDeterrenceFactor(state, siteId),
    theftDeterrenceFactors: theftDeterrenceBreakdown(state, siteId),
    theftExposureFactor: theftExposureFactor(state),
    failedPerimeterAssetIds: failedPerimeterAssetIds(state),
    powered: powerAvailable(state),
    patrolDaysRemaining:
      patrolStamp === undefined ? 0 : Math.max(0, 7 - (now - patrolStamp)),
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
