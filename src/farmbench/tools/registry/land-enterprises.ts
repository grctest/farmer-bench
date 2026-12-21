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
                // A tenure refusal must tell the player how to become
                // eligible: own the parcel or take a lease on it.
                enablingTool:
                  result.code === 'PRECONDITION_FAILED'
                    ? 'create_lease'
                    : undefined,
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
      invoke: (state) => ({
        state,
        code: 'OK',
        data: landEnterpriseStatusView(state),
      }),
    },
  },
];
