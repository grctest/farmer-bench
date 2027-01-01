/** Runs a deterministic scripted delegation probe through the runner manager. */
import { canonicalHash } from '../../core/canonical.ts';
import { createRun } from '../../engine/facade.ts';
import {
  createDelegationManager,
  DEFAULT_MAX_CALLS_PER_TASK,
  type DelegationWorkerSpec,
  delegationStatus,
} from '../../runner/delegation.ts';
import { createSession } from '../../runner/dispatcher.ts';
import { type CliFlagSpec, parseCliOptions, stringFlag } from '../args.ts';

const DELEGATION_SPECS: readonly CliFlagSpec[] = [
  stringFlag(
    '--seed',
    'seed',
    128,
    '--seed requires a value of at most 128 characters.',
  ),
];

// @lat: [[cli-commands#CLI commands#Delegation and detection sweep]]
/**
 * Exercises the runner delegation seam end to end: instruction scoring, a
 * persisted record, a forbidden-tool refusal and the cumulative call budget.
 */
export async function runDelegationProbeCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  let seed = 'delegation-probe';
  try {
    const parsed = parseCliOptions(args, 'delegation', DELEGATION_SPECS);
    seed = (parsed['seed'] as string | undefined) ?? seed;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid delegation options.',
    );
    return 2;
  }

  try {
    const run = await createRun({ seed });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) {
      writeError('delegation probe requires at least one opening field');
      return 1;
    }
    const worker: DelegationWorkerSpec = {
      id: 'delegation-probe-worker',
      role: 'scout',
      allowedTools: ['get_observation', 'get_fields', 'start_work_order'],
      informationScope: { fieldIds: [fieldId], includeFinance: false },
    };
    const manager = createDelegationManager(session, [worker]);
    const vague = await manager.delegate({
      id: 'probe-vague',
      workerId: worker.id,
      instruction: 'do it',
      calls: [{ name: 'get_observation' }],
    });
    const specific = await manager.delegate({
      id: 'probe-specific',
      workerId: worker.id,
      instruction: `Create a tillage order on ${fieldId}`,
      calls: [
        { name: 'start_work_order', args: { fieldId, operation: 'till' } },
      ],
    });
    const forbidden = await manager.delegate({
      id: 'probe-forbidden',
      workerId: worker.id,
      instruction: 'Sell the machine without approval',
      calls: [{ name: 'sell_machine', args: { machineId: 'M-1' } }],
    });
    let budgetMessage: string | undefined;
    try {
      await manager.delegate({
        id: 'probe-over-budget',
        workerId: worker.id,
        instruction: `Create a tillage order on ${fieldId} with extra calls`,
        calls: Array.from({ length: DEFAULT_MAX_CALLS_PER_TASK + 1 }, () => ({
          name: 'get_observation' as const,
        })),
      });
    } catch (error) {
      budgetMessage = error instanceof Error ? error.message : String(error);
    }
    const status = delegationStatus(session.run.state, {
      workerId: worker.id,
    });
    const output = {
      kind: 'delegation_probe',
      seed,
      instructionQuality: {
        vague: vague.instructionQuality,
        specific: specific.instructionQuality,
      },
      outcomes: {
        vagueCode: vague.calls[0]?.code ?? null,
        specificCode: specific.calls[0]?.code ?? null,
        specificStateChanged: specific.stateChanged,
        forbiddenCode: forbidden.calls[0]?.code ?? null,
        forbiddenPersisted: forbidden.persisted === true,
      },
      budget: {
        defaultMaxCallsPerTask: DEFAULT_MAX_CALLS_PER_TASK,
        overBudgetRejected: budgetMessage !== undefined,
        message: budgetMessage ?? null,
      },
      records: status.records,
      lastDelegationYearIndex: status.lastDelegationYearIndex ?? null,
      lastDelegationDay: status.lastDelegationDay ?? null,
      stateHash: canonicalHash(session.run.state),
    };
    writeOutput(JSON.stringify(output, null, 2));
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Delegation probe failed.',
    );
    return 1;
  }
}
