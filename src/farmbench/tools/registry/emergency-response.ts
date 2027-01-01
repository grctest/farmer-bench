/** Tools for opening, responding to and inspecting emergency incidents. */
import {
  INCIDENT_PLAYBOOKS,
  incidentAlerts,
  incidentContainmentRate,
  isIncidentKind,
  openIncident,
  respondToIncident,
  withIncidentResponseScore,
} from '../../engine/emergency-response.ts';
import {
  incidentKindsForEventId,
  scoreEventResponse,
} from '../../engine/events.ts';
import { eventStage } from '../../engine/events-breadth.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

const INCIDENT_KIND_IDS = Object.keys(INCIDENT_PLAYBOOKS) as readonly string[];
const INCIDENT_ACTION_IDS = [
  ...new Set(
    Object.values(INCIDENT_PLAYBOOKS).flatMap((profile) =>
      profile.actions.map((action) => action.id),
    ),
  ),
] as readonly string[];
/**
 * Incident kinds backed by a catalog hazard event. Manual-report kinds with no
 * event source (animal escape, chemical spill) remain reportable without one.
 */
const HAZARD_BACKED_INCIDENT_KINDS: ReadonlySet<string> = new Set([
  'barn_fire',
  'flood',
  'hail',
  'wind',
  'power_outage',
  'replant_squeeze',
]);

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
        'Report an emergency (barn_fire, flood, animal_escape, chemical_spill, power_outage, hail, wind or replant_squeeze). Requires an active hazard event of the matching kind; returns incidentId, remainingActions and deadlineDay; respond with respond_to_incident.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['kind'],
        properties: {
          kind: {
            type: 'string',
            enum: INCIDENT_KIND_IDS,
            description: 'Published playbook incident kind.',
          },
          incidentKind: {
            type: 'string',
            enum: INCIDENT_KIND_IDS,
            description: 'Alias for kind.',
          },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const kind = stringArgAny(input, 'kind', 'incidentKind');
        if (!isIncidentKind(kind)) {
          return { state, code: 'UNKNOWN_ID', data: { kind } };
        }
        const activeHazard = state.events.some(
          (event) =>
            event.startTick <= state.clock.ticks &&
            state.clock.ticks < event.expiresAtTick &&
            incidentKindsForEventId(event.eventId).includes(kind),
        );
        if (HAZARD_BACKED_INCIDENT_KINDS.has(kind) && !activeHazard) {
          return {
            state,
            code: 'NO_ACTIVE_HAZARD',
            data: { kind, enablingTool: 'get_events' },
          };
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
        'Perform one playbook action on an open or escalated incident. Action ids come from open_incident/get_incident_status remainingActions (flood: move_machinery, sandbag, pump; replant_squeeze: get_replant_advice, order_seed, replant_field; power_outage: start_generator, check_cold_chain). Pass assetIds for machine/structure/field targets or fieldId for replant actions. power_outage start_generator enables automatic transfer on an installed fuelled generator and refuses with NO_GENERATOR_SOURCE (buy_automation) or GENERATOR_NEEDS_FUEL (refuel_generator) instead of charging for a no-op. Returns remainingActions, deadlineDay, lossPerDayCents and enablingTool. Any returned responseScore is advisory only and never changes cash, ledger or settlement; responseBasis reports the advisory basis.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['action'],
        anyOf: [
          {
            required: ['incident_id'],
            properties: { incident_id: { type: 'string' } },
          },
          {
            required: ['incidentId'],
            properties: { incidentId: { type: 'string' } },
          },
        ],
        properties: {
          incidentId: {
            type: 'string',
            description:
              'Incident id from the Incidents board (open_incident/get_incident_status).',
          },
          incident_id: { type: 'string' },
          action: {
            type: 'string',
            enum: INCIDENT_ACTION_IDS,
            description:
              'One outstanding playbook action id (flood: move_machinery, sandbag, pump).',
          },
          assetIds: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Optional machine, structure or field ids the flood action protects or pumps; omitted protects every candidate asset.',
          },
          asset_ids: { type: 'array', items: { type: 'string' } },
          fieldId: {
            type: 'string',
            description:
              'Optional field id for a replant_squeeze action (replant_field or order_seed).',
          },
          field_id: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const incidentId = stringArgAny(input, 'incidentId', 'incident_id');
        const action = stringArgAny(input, 'action');
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const rawAssetIds = input['assetIds'] ?? input['asset_ids'];
        const parsedAssetIds = Array.isArray(rawAssetIds)
          ? rawAssetIds.filter(
              (value): value is string => typeof value === 'string',
            )
          : undefined;
        const assetIds =
          parsedAssetIds === undefined || parsedAssetIds.length === 0
            ? fieldId.length > 0
              ? [fieldId]
              : parsedAssetIds
            : parsedAssetIds;
        const result = respondToIncident(
          state,
          incidentId,
          action,
          state.clock,
          assetIds,
        );
        if (!result.ok) {
          return {
            state,
            code: result.code,
            data: {
              incidentId,
              action,
              ...(result.code === 'NO_GENERATOR_SOURCE'
                ? { enablingTool: 'buy_automation' }
                : result.code === 'GENERATOR_NEEDS_FUEL'
                  ? { enablingTool: 'refuel_generator' }
                  : {}),
            },
          };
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
          state:
            score === undefined
              ? result.state
              : withIncidentResponseScore(
                  result.state,
                  result.data.incidentId,
                  score,
                ),
          code: 'OK',
          data: {
            ...result.data,
            advisory: true,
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
