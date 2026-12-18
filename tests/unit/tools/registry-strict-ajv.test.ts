/** Every registered tool schema compiles under the shared strict Ajv instance. */
import { describe, expect, test } from 'bun:test';
import { sharedAjv } from '../../../src/farmbench/catalog/validate.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#tool registry schema export]]

/** Compiles one schema, naming the tool surface when strict Ajv rejects it. */
function expectCompiles(label: string, schema: Record<string, unknown>): void {
  try {
    sharedAjv.compile(schema);
  } catch (error) {
    throw new Error(`${label}: ${(error as Error).message}`, { cause: error });
  }
}

describe('registered tool schemas compile under strict Ajv', () => {
  test('every exported input and output schema compiles', () => {
    const schemas = exportToolSchemas();
    expect(schemas.length).toBeGreaterThan(0);
    for (const schema of schemas) {
      expectCompiles(`${schema.name} input`, schema.inputSchema);
      expectCompiles(`${schema.name} output`, schema.outputSchema);
    }
  }, 30_000);

  test('every tool-level input and validation schema compiles', () => {
    const compiled = new Set<object>();
    for (const tool of TOOL_REGISTRY) {
      for (const [surface, schema] of [
        ['input', tool.inputSchema],
        ['validation', tool.validationInputSchema],
      ] as const) {
        if (schema === undefined || compiled.has(schema)) continue;
        compiled.add(schema);
        expectCompiles(`${tool.name} ${surface}`, schema);
      }
    }
  }, 60_000);

  test('withdraw_negotiation requires one session id spelling', () => {
    const tool = findTool('withdraw_negotiation');
    if (tool === undefined) {
      throw new Error('withdraw_negotiation not registered');
    }
    if (tool.inputSchema === undefined) {
      throw new Error('withdraw_negotiation has no input schema');
    }
    expectCompiles('withdraw_negotiation input', tool.inputSchema);
    expect(validateToolArgs(tool, { sessionId: 'session-1' }).ok).toBe(true);
    expect(validateToolArgs(tool, { session_id: 'session-1' }).ok).toBe(true);
    expect(validateToolArgs(tool, {}).ok).toBe(false);
  });
});
