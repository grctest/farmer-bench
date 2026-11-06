/** Defines agent tools for leasing and managing farm land agreements. */
import { createLeaseAgreement } from '../../engine/lease-engine.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

export const leasesToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 28,
    tool: {
      name: 'create_lease',
      domain: 'leases',
      action: 'create',
      phase: 'M/A/E',
      description: 'Create a lease agreement.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lease = createLeaseAgreement({
          leaseId:
            stringArg(input, 'leaseId') ||
            `LEASE-${(state.leases?.agreements.length ?? 0) + 1}`,
          acres: numberArg(input, 'acres', 0),
          annualRentCentsPerAcre: numberArg(input, 'annualRentCentsPerAcre', 0),
        });
        const agreements = [...(state.leases?.agreements ?? []), lease];
        return {
          state: { ...state, leases: { agreements } },
          code: 'OK',
          data: lease,
        };
      },
    },
  },
];
