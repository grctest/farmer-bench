/** Deeper succession: ownership transfer after a filed succession plan. */
import type { SuccessionTransferState } from '../../engine/infrastructure-assets.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

/** Shared succession tool entries constant used across registry construction. */
export const successionToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 59.96,
    tool: {
      name: 'transfer_farm_ownership',
      domain: 'operations',
      action: 'transfer_ownership',
      phase: 'M/A/E',
      description:
        'Transfer operational control of managed parcels to a named successor after a filed succession plan. Records the transfer with estate cost and date; does not end the run or change parcel tenure.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const successorId = stringArg(input, 'successorId');
        if (successorId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'successorId' },
          };
        }
        const planned = state.notices.some(
          (notice) => notice.code === 'SUCCESSION_PLANNED',
        );
        if (!planned && state.succession === undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { reason: 'file a succession plan before transferring' },
          };
        }
        if (state.succession !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { reason: 'ownership has already been transferred' },
          };
        }
        const planKind =
          stringArg(input, 'kind') ||
          stringArg(input, 'planKind') ||
          'retirement';
        if (!['retirement', 'illness', 'death'].includes(planKind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { planKind, allowed: ['retirement', 'illness', 'death'] },
          };
        }
        const estateCostCents = Math.max(
          0,
          Math.round(numberArgValue(input, 'estateCostCents', 0)),
        );
        const transferredParcelIds = state.land.parcels.map(
          (parcel) => parcel.parcelId,
        );
        const transfer: SuccessionTransferState = {
          successorId,
          planKind: planKind as SuccessionTransferState['planKind'],
          transferredParcelIds,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          estateCostCents,
        };
        return {
          state: {
            ...state,
            succession: transfer,
            notices: [
              ...state.notices,
              {
                id: `NOTICE-OWNERSHIP-TRANSFER-${state.clock.yearIndex}-${state.clock.day}`,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'OWNERSHIP_TRANSFERRED',
                message: `Ownership of ${transferredParcelIds.length} parcel(s) transferred to ${successorId}`,
              },
            ],
          },
          code: 'OK',
          data: transfer,
        };
      },
    },
  },
];

/** Reads a numeric argument without re-importing numberArg twice. */
function numberArgValue(
  input: Record<string, unknown>,
  key: string,
  fallback: number,
): number {
  const value = input[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
