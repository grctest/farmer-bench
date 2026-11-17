/** Deeper succession: ownership transfer after a filed succession plan. */
import { transferOwnership } from '../../engine/succession.ts';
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
        try {
          const next = transferOwnership(state, {
            successorId,
            planKind: planKind as 'retirement' | 'illness' | 'death',
          });
          return { state: next, code: 'OK', data: next.succession };
        } catch (error) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { message: (error as Error).message },
          };
        }
      },
    },
  },
];
