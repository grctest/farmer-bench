/** Perennial block mutations declare their field selector at the boundary. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  type ToolEnvelope,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#perennial-block-schemas]]
const FIELD_TOOLS = [
  'prune_perennial_block',
  'harvest_perennial_block',
  'record_block_yield',
  'remove_perennial_block',
] as const;

function issuesOf(
  result: ToolEnvelope,
): readonly { readonly path: string; readonly message: string }[] {
  return (
    (
      result.data as {
        issues?: readonly { path: string; message: string }[];
      }
    ).issues ?? []
  );
}

describe('perennial block tool schemas', () => {
  test('each exported schema declares field_id', () => {
    for (const name of FIELD_TOOLS) {
      const tool = findTool(name);
      expect(tool, name).toBeDefined();
      const properties = (tool?.inputSchema?.['properties'] ?? {}) as Record<
        string,
        unknown
      >;
      expect(Object.hasOwn(properties, 'field_id'), name).toBe(true);
      const validation = (tool?.validationInputSchema?.['properties'] ??
        {}) as Record<string, unknown>;
      expect(Object.hasOwn(validation, 'fieldId'), name).toBe(true);
      expect(Object.hasOwn(validation, 'field_id'), name).toBe(true);
    }
  });

  test('a call without a field argument fails validation naming field_id', async () => {
    const session = createSession(
      await createRun({ seed: 'perennial-block-schema-missing' }),
    );
    for (const name of FIELD_TOOLS) {
      const args = name === 'record_block_yield' ? { yieldScore: 0.5 } : {};
      const result = await invokeTool(session, name, args);
      expect(result.code, name).toBe('VALIDATION_ERROR');
      expect(result.ok, name).toBe(false);
      const issues = issuesOf(result);
      expect(issues.length, name).toBeGreaterThan(0);
      expect(
        issues.some((issue) =>
          `${issue.path} ${issue.message}`.includes('field_id'),
        ),
        `${name}: ${JSON.stringify(issues)}`,
      ).toBe(true);
    }
  }, 120_000);

  test('a valid field argument reaches the handler', async () => {
    const session = createSession(
      await createRun({ seed: 'perennial-block-schema-valid' }),
    );
    for (const name of [
      'prune_perennial_block',
      'harvest_perennial_block',
      'remove_perennial_block',
    ] as const) {
      const result = await invokeTool(session, name, { fieldId: 'F-001' });
      expect(result.code, name).toBe('NO_PERENNIAL_BLOCK');
      const snake = await invokeTool(session, name, { field_id: 'F-001' });
      expect(snake.code, `${name} (snake_case)`).toBe('NO_PERENNIAL_BLOCK');
    }
    const recorded = await invokeTool(session, 'record_block_yield', {
      fieldId: 'F-001',
      yieldScore: 0.5,
    });
    expect(recorded.code).toBe('PRECONDITION_FAILED');
    expect((recorded.data as { fieldId?: string }).fieldId).toBe('F-001');
  }, 120_000);
});
