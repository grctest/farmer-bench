/** Tools for conservation easements and hunting leases. */
import {
  enrollLandEnterprise,
  honourLandEnterpriseDuty,
  isLandEnterpriseId,
  landEnterpriseStatusView,
  publishedLandEnterpriseBands,
  terminateLandEnterprise,
} from '../../engine/land-enterprises.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[land-water#Land, leases, and water#Reconsidered land enterprises]]
/** Maps an enrollment refusal to the tool that can actually resolve it (CF-03). */
function enablingToolForEnrollFailure(code: string): string | undefined {
  switch (code) {
    case 'PRECONDITION_FAILED':
      // Tenure refusal: own the parcel or take a lease on it.
      return 'create_lease';
    case 'DUPLICATE_ENROLLMENT':
      return 'get_land_enterprise_status';
    case 'FIELD_ALREADY_ENROLLED':
      return 'terminate_land_enterprise';
    case 'FIELD_CROP_IN_PROGRESS':
      return 'terminate_crop';
    default:
      return undefined;
  }
}

/** Tool entries for the land-enterprise surface. */
export const landEnterpriseToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 158,
    tool: {
      name: 'enroll_land_enterprise',
      domain: 'operations',
      action: 'enroll_land_enterprise',
      phase: 'M/A/E',
      description:
        'Enroll field acres for one year in a conservation easement (pays rent, removes cropping) or a hunting lease (pays a fee with a safety obligation).',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: {
            type: 'string',
            description: 'Field to enroll; accepts field_id as an alias.',
          },
          field_id: {
            type: 'string',
            description: 'Field to enroll; snake_case alias of fieldId.',
          },
          kind: {
            type: 'string',
            enum: publishedLandEnterpriseBands().map((band) => band.id),
            description:
              'Published land enterprise id: a conservation easement pays rent per acre and removes cropping; a hunting lease pays a smaller fee with a safety duty.',
          },
          acres: {
            type: 'number',
            exclusiveMinimum: 0,
            description:
              'Acres of the field to enroll; cannot exceed the field acreage.',
          },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['fieldId'],
                properties: { fieldId: { type: 'string' } },
              },
              {
                required: ['field_id'],
                properties: { field_id: { type: 'string' } },
              },
            ],
          },
          {
            required: ['kind', 'acres'],
            properties: {
              kind: {
                type: 'string',
                enum: publishedLandEnterpriseBands().map((band) => band.id),
              },
              acres: { type: 'number', exclusiveMinimum: 0 },
            },
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const kind = stringArgAny(input, 'kind');
        if (!isLandEnterpriseId(kind)) {
          return {
            state,
            code: 'UNKNOWN_PRODUCT',
            data: {
              kind,
              validKinds: publishedLandEnterpriseBands().map((band) => band.id),
              bands: publishedLandEnterpriseBands(),
            },
          };
        }
        const result = enrollLandEnterprise(
          state,
          fieldId,
          kind,
          numberArg(input, 'acres', 0),
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                ...result.data,
                ...landEnterpriseStatusView(result.state),
              },
            }
          : {
              state,
              code: result.code,
              data: {
                fieldId,
                kind,
                enablingTool: enablingToolForEnrollFailure(result.code),
              },
            };
      },
    },
  },
  {
    order: 159,
    tool: {
      name: 'terminate_land_enterprise',
      domain: 'operations',
      action: 'terminate_land_enterprise',
      phase: 'M/A/E',
      description:
        'End an active land enterprise early and repay the published share of its annual payment.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          enrollmentId: { type: 'string' },
          enrollment_id: { type: 'string' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['enrollmentId'],
                properties: { enrollmentId: { type: 'string' } },
              },
              {
                required: ['enrollment_id'],
                properties: { enrollment_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const id = stringArgAny(
          asRecord(args),
          'enrollmentId',
          'enrollment_id',
        );
        const result = terminateLandEnterprise(state, id, state.clock);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                ...result.data,
                clawbackPreviews: landEnterpriseStatusView(result.state)
                  .clawbackPreviews,
              },
            }
          : { state, code: result.code, data: { id } };
      },
    },
  },
  {
    order: 159.5,
    tool: {
      name: 'honour_land_enterprise_duty',
      domain: 'operations',
      action: 'honour_land_enterprise_duty',
      phase: 'M/A/E',
      description:
        'Acknowledge a conservation-easement stewardship or hunting-lease safety duty before its due day, avoiding the clawback.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          enrollmentId: { type: 'string' },
          enrollment_id: { type: 'string' },
          dutyCode: { type: 'string' },
          duty_code: { type: 'string' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['enrollmentId'],
                properties: { enrollmentId: { type: 'string' } },
              },
              {
                required: ['enrollment_id'],
                properties: { enrollment_id: { type: 'string' } },
              },
            ],
          },
          {
            anyOf: [
              {
                required: ['dutyCode'],
                properties: { dutyCode: { type: 'string' } },
              },
              {
                required: ['duty_code'],
                properties: { duty_code: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const enrollmentId = stringArgAny(
          input,
          'enrollmentId',
          'enrollment_id',
        );
        const dutyCode = stringArgAny(input, 'dutyCode', 'duty_code');
        const result = honourLandEnterpriseDuty(
          state,
          enrollmentId,
          dutyCode,
          state.clock,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { enrollmentId, dutyCode } };
      },
    },
  },
  {
    order: 160,
    tool: {
      name: 'get_land_enterprise_status',
      domain: 'operations',
      action: 'get_land_enterprise_status',
      phase: '*',
      readOnly: true,
      description:
        'Report active land enrollments, their cash flows and obligation alerts. Read-only.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {},
      },
      invoke: (state, _args, context) => ({
        state,
        code: 'OK',
        data: landEnterpriseStatusView(state, context?.catalog),
      }),
    },
  },
];
