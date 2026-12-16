/**
 * Root-caller-trust policy: a declared argument is honoured, echoed in the
 * result, or rejected with a structured `unsupportedArgs` issue.
 */
import { afterEach, describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  ECHOED_SOURCE_ARG_KEYS,
  ignoredArgPolicyReport,
  ignoredArgPolicyViolations,
  unsupportedToolArgs,
  validateToolArgs,
} from '../../../src/farmbench/runner/tool-validation.ts';
import {
  findTool,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-runner#Runner unit tests#enh-ignored-args-policy]]
const ENV_KEY = 'FARMBENCH_STRICT_SCHEMAS';

function syntheticTool(
  name: string,
  inputSchema?: Record<string, unknown>,
): ToolDefinition {
  return {
    name,
    domain: 'field_work',
    action: 'synthetic',
    phase: 'M/A/E',
    description: 'synthetic policy fixture',
    ...(inputSchema === undefined ? {} : { inputSchema }),
    invoke: () => ({ state: {} as never, code: 'OK', data: {} }),
  };
}

function registryTool(name: string): ToolDefinition {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool;
}

afterEach(() => {
  delete process.env[ENV_KEY];
});

describe('declared-argument policy', () => {
  test('a declared argument the handler does not honour is rejected', () => {
    const tool = syntheticTool('terminate_crop', {
      type: 'object',
      additionalProperties: true,
      properties: { seed_units: { type: 'number' } },
    });
    const outcome = validateToolArgs(tool, { seed_units: 10 });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) throw new Error('expected rejection');
    expect(outcome.unsupportedArgs).toEqual(['seed_units']);
    expect(outcome.issues).toEqual([
      {
        path: '/seed_units',
        message: expect.stringContaining('not honoured'),
      },
    ]);
  });

  test('an undeclared key on a permissive schema keeps its old tolerance', () => {
    const tool = syntheticTool('terminate_crop', {
      type: 'object',
      additionalProperties: true,
      properties: { field_id: { type: 'string' } },
    });
    expect(validateToolArgs(tool, { mysteryArg: 1 }).ok).toBe(true);
  });

  test('a sourced echo key is admitted because the result reports it', () => {
    expect(ECHOED_SOURCE_ARG_KEYS.has('priceCents')).toBe(true);
    expect(ECHOED_SOURCE_ARG_KEYS.has('grade')).toBe(true);
    const tool = registryTool('terminate_crop');
    const outcome = validateToolArgs(tool, {
      fieldId: 'F-001',
      moisturePct: 12,
    });
    expect(outcome.ok).toBe(true);
  });

  test('audited echoed keys are admitted and audited unsupported keys are not', () => {
    expect(
      unsupportedToolArgs(registryTool('give_lease_notice'), {
        leaseId: 'L-1',
        filedDay: 4,
      }),
    ).toEqual([]);
    const rejected = validateToolArgs(registryTool('apply_grant'), {
      programId: 'arc_plc',
      strict: true,
    });
    expect(rejected.ok).toBe(false);
    if (rejected.ok) throw new Error('expected rejection');
    expect(rejected.unsupportedArgs).toContain('strict');
  });

  test('required-argument extras stay scoped to their alias family', () => {
    const terminate = registryTool('terminate_crop').inputSchema;
    expect(terminate).toBeDefined();
    const terminateProps = Object.keys(
      (terminate?.['properties'] ?? {}) as Record<string, unknown>,
    );
    expect(terminateProps).not.toContain('seed_units');
    expect(terminateProps).not.toContain('rate_l_ac');
    const plant = registryTool('plant_field').inputSchema;
    const plantProps = Object.keys(
      (plant?.['properties'] ?? {}) as Record<string, unknown>,
    );
    expect(plantProps).toContain('seed_units');
  });
});

describe('strict schema mode composes with the policy', () => {
  test('default mode tolerates the shared migration vocabulary', () => {
    const tool = syntheticTool('unregistered_policy_fixture', {
      type: 'object',
      additionalProperties: true,
      properties: { herd_id: { type: 'string' } },
    });
    expect(validateToolArgs(tool, { herd_id: 'H-1' }).ok).toBe(true);
  });

  test('strict mode requires a recorded handler surface', () => {
    process.env[ENV_KEY] = '1';
    const tool = syntheticTool('unregistered_policy_fixture', {
      type: 'object',
      additionalProperties: true,
      properties: { herd_id: { type: 'string' } },
    });
    const outcome = validateToolArgs(tool, { herd_id: 'H-1' });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) throw new Error('expected rejection');
    expect(outcome.unsupportedArgs).toEqual(['herd_id']);
  });
});

describe('policy report', () => {
  test('every declared argument of every registered tool is classified', () => {
    const rows = ignoredArgPolicyReport(TOOL_REGISTRY);
    expect(rows.length).toBe(TOOL_REGISTRY.length);
    expect(ignoredArgPolicyViolations(rows)).toEqual([]);
  });
});

describe('dispatcher surfaces unsupportedArgs', () => {
  test('a rejected declared argument reaches the failure envelope', async () => {
    const run = await createRun({ seed: 'ignored-args-policy' });
    const session = createSession(run);
    const result = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      strict: true,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(
      (result.data as { unsupportedArgs?: readonly string[] }).unsupportedArgs,
    ).toContain('strict');
  });
});
