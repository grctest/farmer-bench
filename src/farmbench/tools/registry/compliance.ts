/** Defines agent tools for compliance filings, records, and regulatory checks. */
import { filingPenaltyCents } from '../../engine/compliance.ts';
import { forceMajeureGranted } from '../../engine/m7-remaining.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
} from '../registry-types.ts';

export const complianceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 34,
    tool: {
      name: 'file_report',
      domain: 'compliance',
      action: 'file_report',
      phase: 'M/A/E',
      description: 'File a report and return any penalty.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const penalty = filingPenaltyCents(
          numberArg(input, 'daysLate', 0),
          numberArg(input, 'dailyPenaltyCents', 0),
          numberArg(input, 'capCents', 0),
        );
        return { state, code: 'OK', data: { penaltyCents: penalty } };
      },
    },
  },
  {
    order: 39,
    tool: {
      name: 'get_force_majeure',
      domain: 'compliance',
      action: 'get_force_majeure',
      phase: '*',
      description: 'Evaluate force majeure.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const granted = forceMajeureGranted(
          numberArg(input, 'trafficabilityZeroTicks', 0),
          numberArg(input, 'windowTicks', 0),
          input.filed === true,
        );
        return { state, code: 'OK', data: { granted } };
      },
    },
  },
];
