/**
 * Emergency incident response with explicit playbooks.
 *
 * Incidents are optional farm-level records. Opening one creates notices and
 * alerts; responding posts real costs and containment work. Runs without
 * incidents keep their existing state and hashes.
 */
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[runner-scripts#Emergency response playbooks]]
/** Published emergency kinds with response actions and unmitigated loss. */
export const INCIDENT_PLAYBOOKS = {
  barn_fire: {
    label: 'Barn or structure fire',
    lossPerDayCents: 45_000,
    deadlineDays: 1,
    actions: [
      { id: 'evacuate', label: 'Evacuate people and animals', costCents: 4000 },
      { id: 'call_fire_service', label: 'Call fire service', costCents: 2000 },
      { id: 'isolate_power', label: 'Isolate power and fuel', costCents: 1500 },
    ],
  },
  flood: {
    label: 'Field or yard flooding',
    lossPerDayCents: 22_000,
    deadlineDays: 2,
    actions: [
      {
        id: 'move_machinery',
        label: 'Move machinery to high ground',
        costCents: 3500,
      },
      { id: 'sandbag', label: 'Sandbag critical openings', costCents: 2500 },
      { id: 'pump', label: 'Pump standing water', costCents: 3000 },
    ],
  },
  animal_escape: {
    label: 'Livestock escape',
    lossPerDayCents: 8_000,
    deadlineDays: 1,
    actions: [
      {
        id: 'check_fence',
        label: 'Check and close the breach',
        costCents: 1200,
      },
      { id: 'recover', label: 'Recover escaped stock', costCents: 2200 },
    ],
  },
  chemical_spill: {
    label: 'Chemical or fuel spill',
    lossPerDayCents: 18_000,
    deadlineDays: 1,
    actions: [
      { id: 'contain', label: 'Contain the spill', costCents: 2800 },
      { id: 'notify', label: 'Notify the regulator', costCents: 600 },
      { id: 'clean_up', label: 'Clean up and dispose', costCents: 3600 },
    ],
  },
  power_outage: {
    label: 'Grid power outage',
    lossPerDayCents: 12_000,
    deadlineDays: 1,
    actions: [
      {
        id: 'start_generator',
        label: 'Start generator and transfer',
        costCents: 1800,
      },
      {
        id: 'check_cold_chain',
        label: 'Check milk and cooler loads',
        costCents: 1400,
      },
    ],
  },
} as const;

/** One incident kind. */
export type IncidentKind = keyof typeof INCIDENT_PLAYBOOKS;

/** Upper bound on retained incidents. */
export const MAX_INCIDENTS = 12;

/** Upper bound on retained action records per incident. */
export const MAX_INCIDENT_ACTIONS = 8;

/** True when a string names a published incident kind. */
export function isIncidentKind(value: string): value is IncidentKind {
  return Object.hasOwn(INCIDENT_PLAYBOOKS, value);
}

/** One bounded response action on an incident. */
export interface IncidentActionRecord {
  readonly action: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly costCents: number;
}

/** One bounded incident with its response progress. */
export interface IncidentState {
  readonly id: string;
  readonly kind: IncidentKind;
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly status: 'open' | 'contained' | 'escalated';
  readonly actions: readonly IncidentActionRecord[];
  readonly lossPosted: boolean;
}

/** Augmentation: incidents are an optional extended-system seam. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly incidents?: readonly IncidentState[];
  }
}

/** Result of an incident action. */
export type IncidentResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly incidentId: string;
        readonly contained: boolean;
      };
    }
  | { readonly ok: false; readonly code: string };

/** Opens one incident and records a high-severity notice. */
export function openIncident(
  state: FarmState,
  kind: IncidentKind,
  clock: SimClock,
  seed: string,
): IncidentResult {
  const profile = INCIDENT_PLAYBOOKS[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const incidents = state.extendedSystems?.incidents ?? [];
  if (incidents.length >= MAX_INCIDENTS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const draw = uniform(seed, 'events', clock.day, `incident:${kind}`, 0);
  const id = `INC-${clock.yearIndex}-${clock.day}-${Math.floor(draw * 1_000_000)}`;
  const incident: IncidentState = {
    id,
    kind,
    openedYearIndex: clock.yearIndex,
    openedDay: clock.day,
    status: 'open',
    actions: [],
    lossPosted: false,
  };
  const notice = {
    id: `NOTICE-${id}`,
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
    code: `INCIDENT_${kind.toUpperCase()}`,
    message: `${profile.label} reported`,
  };
  return {
    ok: true,
    state: {
      ...state,
      notices: [...state.notices, notice],
      extendedSystems: {
        ...state.extendedSystems,
        incidents: [...incidents, incident],
      },
    },
    data: { incidentId: id, contained: false },
  };
}

/** Performs one playbook action, charging its cost to the farm. */
export function respondToIncident(
  state: FarmState,
  incidentId: string,
  action: string,
  clock: SimClock,
): IncidentResult {
  const incidents = state.extendedSystems?.incidents ?? [];
  const index = incidents.findIndex((candidate) => candidate.id === incidentId);
  const incident = incidents[index];
  if (incident === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (incident.status !== 'open') {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const profile = INCIDENT_PLAYBOOKS[incident.kind];
  const step = profile.actions.find((entry) => entry.id === action);
  if (step === undefined) return { ok: false, code: 'VALIDATION_ERROR' };
  if (incident.actions.some((entry) => entry.action === action)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (incident.actions.length >= MAX_INCIDENT_ACTIONS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < step.costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const actions = [
    ...incident.actions,
    {
      action,
      yearIndex: clock.yearIndex,
      day: clock.day,
      costCents: step.costCents,
    },
  ];
  const contained = actions.length >= profile.actions.length;
  const updated: IncidentState = {
    ...incident,
    actions,
    status: contained ? 'contained' : 'open',
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Incident response: ${action} on ${incident.kind}`,
    [
      {
        accountId: 'repairs',
        direction: 'debit',
        amountCents: step.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: step.costCents,
      },
    ],
  );
  const nextIncidents = [...incidents];
  nextIncidents[index] = updated;
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: { ...state.extendedSystems, incidents: nextIncidents },
    },
    data: { incidentId, contained },
  };
}

/** Posts one unmitigated-loss charge per overdue open incident at Night. */
export function advanceIncidentsNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const incidents = state.extendedSystems?.incidents;
  if (incidents === undefined) return state;
  const now = clock.yearIndex * 365 + clock.day;
  let ledger = state.ledger;
  let changed = false;
  const next = incidents.map((incident) => {
    const profile = INCIDENT_PLAYBOOKS[incident.kind];
    const elapsed = now - (incident.openedYearIndex * 365 + incident.openedDay);
    if (
      incident.status !== 'open' ||
      incident.lossPosted ||
      elapsed <= profile.deadlineDays
    ) {
      return incident;
    }
    changed = true;
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Unmitigated incident loss: ${incident.kind}`,
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: profile.lossPerDayCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: profile.lossPerDayCents,
        },
      ],
    );
    return { ...incident, status: 'escalated' as const, lossPosted: true };
  });
  if (!changed) return state;
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: { ...state.extendedSystems, incidents: next },
  };
}

/** Open or escalated incidents needing agent attention. */
export function incidentAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  return (state.extendedSystems?.incidents ?? [])
    .filter(
      (incident) =>
        incident.status === 'open' || incident.status === 'escalated',
    )
    .map((incident) => ({
      id: `incident:${incident.id}`,
      kind: 'event' as const,
      message: `${INCIDENT_PLAYBOOKS[incident.kind].label} (${incident.status})`,
      severity: 'high' as const,
    }));
}

/** Bounded 0..100 share of incidents that were contained. */
export function incidentContainmentRate(state: FarmState): number {
  const incidents = state.extendedSystems?.incidents ?? [];
  if (incidents.length === 0) return 100;
  const contained = incidents.filter(
    (incident) => incident.status === 'contained',
  ).length;
  return Math.round((contained / incidents.length) * 100);
}
