/** Tools for the daily operations logbook and audit-readiness readouts. */
import {
  fileOperationsLog,
  operationsLogCoverage,
  recordsDue,
} from '../../engine/operations-log.ts';
import {
  cleanAuditCreditCents,
  verificationFieldsFor,
} from '../../engine/verification.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Records and logbooks]]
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
        'File one daily operations-log entry (action, optional target, work order and note). Bounded history; the entry is treated as agent-filed evidence at inspection.',
      // The handler reads these keys, so the provider schema must declare
      // them (both spellings) instead of hiding them in a fallback.
      inputSchema: schemaWithExtraArgs('file_log_entry', 'documents', {
        actionId: { type: 'string' },
        actor: { type: 'string' },
        note: { type: 'string' },
        targetId: { type: 'string' },
        target_id: { type: 'string' },
        workOrderId: { type: 'string' },
        work_order_id: { type: 'string' },
      }),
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
        const workOrderId = stringArgAny(input, 'workOrderId', 'work_order_id');
        const result = fileOperationsLog(state, {
          action: stringArgAny(input, 'action', 'actionId'),
          actor: actor.length > 0 ? actor : undefined,
          targetId: targetId.length > 0 ? targetId : undefined,
          note: note.length > 0 ? note : undefined,
          workOrderId: workOrderId.length > 0 ? workOrderId : undefined,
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
  {
    order: 99.3,
    tool: {
      name: 'get_verification_status',
      domain: 'documents',
      action: 'get_verification_status',
      phase: '*',
      readOnly: true,
      description:
        'Report accumulated behind-the-machine check outcomes, rework, operation-log coverage, chain-duty completeness and whether the clean-audit credit gate is currently satisfied. Read-only; never reveals hidden state.',
      invoke: (state) => {
        const fields = verificationFieldsFor(state);
        const unmetPrerequisites: string[] = [];
        if (fields.checks === 0) unmetPrerequisites.push('no_verification');
        if (fields.issues > 0) unmetPrerequisites.push('outstanding_issues');
        if (fields.missingRecords > 0)
          unmetPrerequisites.push('missing_records');
        if (fields.operationsLogCoveragePct < 100) {
          unmetPrerequisites.push('operations_log_coverage');
        }
        if (
          fields.chainDutiesTotal === 0 ||
          fields.chainDutiesComplete < fields.chainDutiesTotal
        ) {
          unmetPrerequisites.push('chain_duties');
        }
        return {
          state,
          code: 'OK',
          data: {
            ...fields,
            cleanAuditCreditCents: cleanAuditCreditCents(state),
            unmetPrerequisites,
          },
        };
      },
    },
  },
];
