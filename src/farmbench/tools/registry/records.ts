/** Tools for the daily operations logbook and audit-readiness readouts. */
// @lat: [[compliance-trade#Records and logbooks]]
import {
  fileOperationsLog,
  operationsLogCoverage,
  recordsDue,
} from '../../engine/operations-log.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

/** Tool entries for logging field work and checking audit readiness. */
export const recordsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 99.1,
    tool: {
      name: 'file_log_entry',
      domain: 'documents',
      action: 'file_log_entry',
      phase: 'M/A/E',
      description:
        'File one daily operations-log entry (action, optional target and note). Bounded history; the entry is treated as agent-filed evidence at inspection.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const actor = stringArgAny(input, 'actor');
        const targetId = stringArgAny(
          input,
          'targetId',
          'target_id',
          'fieldId',
        );
        const note = stringArgAny(input, 'note');
        const result = fileOperationsLog(state, {
          action: stringArgAny(input, 'action', 'actionId'),
          actor: actor.length > 0 ? actor : undefined,
          targetId: targetId.length > 0 ? targetId : undefined,
          note: note.length > 0 ? note : undefined,
        });
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { action: input['action'] } };
      },
    },
  },
  {
    order: 99.2,
    tool: {
      name: 'get_records_status',
      domain: 'documents',
      action: 'get_records_status',
      phase: '*',
      readOnly: true,
      description:
        'Report operations-log coverage and the completed field work still missing a log entry. Read-only; never reveals hidden state.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const limit = numberArg(input, 'limit', 12);
        return {
          state,
          code: 'OK',
          data: {
            coveragePct: operationsLogCoverage(state),
            entries: (state.extendedSystems?.operationsLog ?? []).slice(-20),
            due: recordsDue(state).slice(0, Math.max(0, Math.min(50, limit))),
          },
        };
      },
    },
  },
];
