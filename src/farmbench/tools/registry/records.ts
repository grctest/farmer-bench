/** Tools for the daily operations logbook and audit-readiness readouts. */
import {
  fileOperationsLog,
  MAX_OPERATIONS_LOG_ENTRIES,
  operationsLogCoverage,
  recordsDue,
} from '../../engine/operations-log.ts';
import { VERIFY_CHECK_KINDS } from '../../engine/state/foundation-seams.ts';
import {
  BIN_PROBE_MOISTURE_LIMIT_PCT,
  checkKindForOperation,
  cleanAuditCreditCents,
  DIG_MIN_SKILL,
  settleCleanAuditCredit,
  VERIFY_MIN_CONDITION,
  verificationFieldsFor,
  verificationReadingsForOrder,
  verificationResourcesForOrder,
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
          ? {
              state: settleCleanAuditCredit(result.state),
              code: 'OK',
              data: result.data,
            }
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
      // limit sizes both the returned entries slice and the due list, so the
      // schema must admit the full ring-buffer bound rather than the generic
      // read-tool cap of 25.
      inputSchema: schemaWithExtraArgs('get_records_status', 'documents', {
        limit: { type: 'integer', minimum: 1, maximum: 120 },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const rawLimit = numberArg(input, 'limit', 12);
        const limit = Number.isFinite(rawLimit)
          ? Math.max(
              1,
              Math.min(MAX_OPERATIONS_LOG_ENTRIES, Math.floor(rawLimit)),
            )
          : 12;
        return {
          state,
          code: 'OK',
          data: {
            coveragePct: operationsLogCoverage(state),
            limit,
            entries: (state.extendedSystems?.operationsLog ?? []).slice(-limit),
            due: recordsDue(state, limit),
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
        'Report accumulated behind-the-machine check outcomes, rework, operation-log coverage, chain-duty completeness, the published gate thresholds and whether the clean-audit credit gate is currently satisfied. Supply workOrderId, machineId or operatorId to see a pre-flight readiness check against VERIFY_MIN_CONDITION, DIG_MIN_SKILL and BIN_PROBE_MOISTURE_LIMIT_PCT. Read-only; never reveals hidden state.',
      inputSchema: schemaWithExtraArgs('get_verification_status', 'documents', {
        workOrderId: { type: 'string' },
        work_order_id: { type: 'string' },
        id: { type: 'string' },
        machineId: { type: 'string' },
        machine_id: { type: 'string' },
        operatorId: { type: 'string' },
        operator_id: { type: 'string' },
        operator: { type: 'string' },
        checkKind: { type: 'string', enum: [...VERIFY_CHECK_KINDS] },
        check_kind: { type: 'string', enum: [...VERIFY_CHECK_KINDS] },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const fields = verificationFieldsFor(state);
        const readiness = fields.auditReadiness;
        const unmetPrerequisites: string[] = [];
        if (!readiness.hasCurrentYearChecks) {
          unmetPrerequisites.push('no_verification');
        }
        if (readiness.openIssue || !readiness.allPass) {
          unmetPrerequisites.push('outstanding_issues');
        }
        if (readiness.missingRecords > 0 || readiness.yearMissingRecords) {
          unmetPrerequisites.push('missing_records');
        }
        if (!readiness.operationsLogCoverageComplete) {
          unmetPrerequisites.push('operations_log_coverage');
        }
        if (fields.chainDutiesTotal === 0 || !readiness.chainTraceable) {
          unmetPrerequisites.push('chain_duties');
        }
        if (!readiness.movementEvidenceOk) {
          unmetPrerequisites.push('movement_evidence');
        }
        const workOrderId = stringArgAny(
          input,
          'workOrderId',
          'work_order_id',
          'id',
        );
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const operatorId = stringArgAny(
          input,
          'operatorId',
          'operator_id',
          'operator',
        );
        const order =
          workOrderId.length === 0
            ? undefined
            : state.workOrders.find(
                (candidate) => candidate.id === workOrderId,
              );
        const rawCheck = stringArgAny(input, 'checkKind', 'check_kind');
        const checkKind = (VERIFY_CHECK_KINDS as readonly string[]).includes(
          rawCheck,
        )
          ? (rawCheck as (typeof VERIFY_CHECK_KINDS)[number])
          : order === undefined
            ? null
            : checkKindForOperation(order.operation);
        let ready: Record<string, unknown> | undefined;
        if (
          workOrderId.length > 0 ||
          machineId.length > 0 ||
          operatorId.length > 0
        ) {
          const kind = checkKind ?? 'dig_check';
          const resources = verificationResourcesForOrder(state, kind, order);
          const machine =
            machineId.length === 0
              ? undefined
              : state.machinery.machines.find(
                  (candidate) => candidate.machineId === machineId,
                );
          const worker =
            operatorId.length === 0 || operatorId === 'W-owner'
              ? undefined
              : state.labour?.workers.find(
                  (candidate) => candidate.id === operatorId,
                );
          const conditionPct = resources.machineCondition ?? machine?.condition;
          const skill =
            resources.workerSkill ??
            (operatorId === 'W-owner' ? 1.5 : worker?.skill);
          const readings = verificationReadingsForOrder(
            state,
            'bin_probe',
            order,
          );
          const grainMoisturePct = readings.grainMoisturePct;
          const gateOk = (value: number | undefined, floor: number) =>
            value === undefined || value >= floor;
          ready = {
            workOrderId: order?.id ?? null,
            checkKind: kind,
            conditionPct: conditionPct ?? null,
            minCondition: VERIFY_MIN_CONDITION,
            skill: skill ?? null,
            minSkill: DIG_MIN_SKILL,
            grainMoisturePct: grainMoisturePct ?? null,
            maxMoisture: BIN_PROBE_MOISTURE_LIMIT_PCT,
            ready:
              gateOk(conditionPct, VERIFY_MIN_CONDITION) &&
              gateOk(skill, DIG_MIN_SKILL) &&
              (grainMoisturePct === undefined ||
                grainMoisturePct <= BIN_PROBE_MOISTURE_LIMIT_PCT),
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            ...fields,
            cleanAuditCreditCents: cleanAuditCreditCents(state),
            unmetPrerequisites,
            gates: {
              minMachineCondition: VERIFY_MIN_CONDITION,
              minDigSkill: DIG_MIN_SKILL,
              maxGrainMoisturePct: BIN_PROBE_MOISTURE_LIMIT_PCT,
              checkKinds: [...VERIFY_CHECK_KINDS],
            },
            ...(ready === undefined ? {} : { readiness: ready }),
          },
        };
      },
    },
  },
];
