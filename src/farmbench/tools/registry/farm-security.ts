/** Tools for security controls, patrols and alarm response. */
import {
  installSecurityControl,
  investigateSecurityAlarm,
  isSecurityControlId,
  raiseSecurityAlarm,
  runSecurityPatrol,
  SECURITY_CONTROL_IDS,
  securityStatusView,
} from '../../engine/farm-security.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[land-water#Land, leases, and water#Farm security]]
/** Tool entries for the optional farm-security surface. */
export const farmSecurityToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 96.1,
    tool: {
      name: 'install_security_control',
      domain: 'operations',
      action: 'install_security_control',
      phase: 'M/A/E',
      description:
        'Buy a lighting, alarm, lock or GPS tracker control at a farm site. Bounded in number and priced against expected theft loss.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['siteId', 'controlId'],
        properties: {
          siteId: { type: 'string', minLength: 1 },
          site_id: { type: 'string', minLength: 1 },
          controlId: { type: 'string', enum: [...SECURITY_CONTROL_IDS] },
          control_id: { type: 'string', enum: [...SECURITY_CONTROL_IDS] },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const siteId = stringArgAny(input, 'siteId', 'site_id');
        const controlId = stringArgAny(input, 'controlId', 'control_id');
        if (!isSecurityControlId(controlId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { controlId } };
        }
        const result = installSecurityControl(
          state,
          siteId,
          controlId,
          state.clock,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code:
                result.code === 'POWER_UNAVAILABLE'
                  ? 'PRECONDITION_FAILED'
                  : result.code,
              data: {
                siteId,
                controlId,
                ...(result.code === 'POWER_UNAVAILABLE'
                  ? {
                      reason: 'POWER_UNAVAILABLE',
                      enablingTool: 'refuel_generator',
                    }
                  : {}),
              },
            };
      },
    },
  },
  {
    order: 96.2,
    tool: {
      name: 'run_security_patrol',
      domain: 'operations',
      action: 'run_security_patrol',
      phase: 'M/A/E',
      description:
        'Pay for one site patrol. A fresh patrol lowers realized theft loss for seven days.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['siteId'],
        properties: {
          siteId: { type: 'string', minLength: 1 },
          site_id: { type: 'string', minLength: 1 },
        },
      },
      invoke: (state, args) => {
        const siteId = stringArgAny(asRecord(args), 'siteId', 'site_id');
        const result = runSecurityPatrol(state, siteId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { siteId } };
      },
    },
  },
  {
    order: 96.3,
    tool: {
      name: 'raise_security_alarm',
      domain: 'operations',
      action: 'raise_security_alarm',
      phase: 'M/A/E',
      description:
        'Raise one bounded alarm event at a site. Uninvestigated alarms appear as high-severity alerts.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['siteId'],
        properties: {
          siteId: { type: 'string', minLength: 1 },
          site_id: { type: 'string', minLength: 1 },
        },
      },
      invoke: (state, args, context) => {
        const siteId = stringArgAny(asRecord(args), 'siteId', 'site_id');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const result = raiseSecurityAlarm(state, siteId, state.clock, seed);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { siteId } };
      },
    },
  },
  {
    order: 96.4,
    tool: {
      name: 'investigate_security_alarm',
      domain: 'operations',
      action: 'investigate_security_alarm',
      phase: 'M/A/E',
      description:
        'Investigate one open alarm at a real labour cost and clear its alert.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['alarmId'],
        properties: {
          alarmId: { type: 'string', minLength: 1 },
          alarm_id: { type: 'string', minLength: 1 },
        },
      },
      invoke: (state, args) => {
        const alarmId = stringArgAny(asRecord(args), 'alarmId', 'alarm_id');
        const result = investigateSecurityAlarm(state, alarmId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { alarmId } };
      },
    },
  },
  {
    order: 96.5,
    tool: {
      name: 'get_security_status',
      domain: 'operations',
      action: 'get_security_status',
      phase: '*',
      readOnly: true,
      description:
        'Report installed controls, alarms, patrol recency, deterrence and payback economics, optionally narrowed to one site by siteId. Read-only.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          siteId: { type: 'string' },
          site_id: { type: 'string' },
        },
      },
      invoke: (state, args) => ({
        state,
        code: 'OK',
        data: securityStatusView(
          state,
          stringArgAny(asRecord(args), 'siteId', 'site_id') || undefined,
        ),
      }),
    },
  },
];
