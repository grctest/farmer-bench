/** Tools for opening, responding to and inspecting emergency incidents. */
// @lat: [[runner-scripts#Emergency response playbooks]]
import {
  incidentAlerts,
  incidentContainmentRate,
  isIncidentKind,
  openIncident,
  respondToIncident,
} from '../../engine/emergency-response.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

/** Tool entries for the incident-response surface. */
export const emergencyResponseToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 95.1,
    tool: {
      name: 'open_incident',
      domain: 'operations',
      action: 'open_incident',
      phase: 'M/A/E',
      description:
        'Report an emergency (barn_fire, flood, animal_escape, chemical_spill or power_outage). Opens a bounded incident with a playbook and a high-severity alert.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const kind = stringArgAny(input, 'kind', 'incidentKind');
        if (!isIncidentKind(kind)) {
          return { state, code: 'UNKNOWN_ID', data: { kind } };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const result = openIncident(state, kind, state.clock, seed);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { kind } };
      },
    },
  },
  {
    order: 95.2,
    tool: {
      name: 'respond_to_incident',
      domain: 'operations',
      action: 'respond_to_incident',
      phase: 'M/A/E',
      description:
        'Perform one playbook action on an open incident. Charges the response cost and marks the incident contained once every required action is done.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const incidentId = stringArgAny(input, 'incidentId', 'incident_id');
        const action = stringArgAny(input, 'action');
        const result = respondToIncident(
          state,
          incidentId,
          action,
          state.clock,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { incidentId, action } };
      },
    },
  },
  {
    order: 95.3,
    tool: {
      name: 'get_incident_status',
      domain: 'operations',
      action: 'get_incident_status',
      phase: '*',
      readOnly: true,
      description:
        'Report open incidents, their playbook progress and the farm-wide containment rate. Read-only.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          incidents: state.extendedSystems?.incidents ?? [],
          alerts: incidentAlerts(state).length,
          containmentPct: incidentContainmentRate(state),
        },
      }),
    },
  },
];
