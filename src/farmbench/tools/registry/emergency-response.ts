/** Tools for opening, responding to and inspecting emergency incidents. */
import {
  incidentAlerts,
  incidentContainmentRate,
  isIncidentKind,
  openIncident,
  respondToIncident,
} from '../../engine/emergency-response.ts';
import { scoreEventResponse } from '../../engine/events.ts';
import { eventStage } from '../../engine/events-breadth.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[runner-scripts#Scripted runs and runners#Emergency response playbooks]]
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
        'Report an emergency (barn_fire, flood, animal_escape, chemical_spill, power_outage, hail, wind or replant_squeeze). Returns incidentId, remainingActions and deadlineDay; respond with respond_to_incident.',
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
        'Perform one playbook action on an open or escalated incident. Action ids come from open_incident/get_incident_status remainingActions (flood: move_machinery, sandbag, pump). Returns remainingActions, deadlineDay, lossPerDayCents and enablingTool.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          incidentId: {
            type: 'string',
            description:
              'Incident id from the Incidents board (open_incident/get_incident_status).',
          },
          incident_id: { type: 'string' },
          action: {
            type: 'string',
            description:
              'One outstanding playbook action id (flood: move_machinery, sandbag, pump).',
          },
          assetIds: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Optional machine or structure ids the flood action protects; omitted protects every candidate asset.',
          },
          asset_ids: { type: 'array', items: { type: 'string' } },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const incidentId = stringArgAny(input, 'incidentId', 'incident_id');
        const action = stringArgAny(input, 'action');
        const rawAssetIds = input['assetIds'] ?? input['asset_ids'];
        const assetIds = Array.isArray(rawAssetIds)
          ? rawAssetIds.filter(
              (value): value is string => typeof value === 'string',
            )
          : undefined;
        const result = respondToIncident(
          state,
          incidentId,
          action,
          state.clock,
          assetIds,
        );
        if (!result.ok) {
          return { state, code: result.code, data: { incidentId, action } };
        }
        const linked = result.data.eventId
          ? result.state.events.find(
              (event) => event.id === result.data.eventId,
            )
          : undefined;
        const severity = linked?.severity ?? result.data.severity;
        const score =
          severity === undefined
            ? undefined
            : scoreEventResponse(
                {
                  severity,
                  stage: linked
                    ? eventStage(linked, state.clock.ticks)
                    : 'active',
                },
                result.data.contained ? 'mitigated' : 'monitored',
              );
        return {
          state: result.state,
          code: 'OK',
          data: {
            ...result.data,
            ...(score === undefined
              ? { responseBasis: 'ADVISORY_ONLY' }
              : { responseScore: score, responseBasis: 'event' }),
          },
        };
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
          alerts: incidentAlerts(state),
          containmentPct: incidentContainmentRate(state),
          enablingTool: 'respond_to_incident',
        },
      }),
    },
  },
];
