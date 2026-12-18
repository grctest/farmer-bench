/** Consultation schemas compile under strict Ajv and reject a missing brief. */
import { describe, expect, test } from 'bun:test';
import { sharedAjv } from '../../../src/farmbench/catalog/validate.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { consultationToolEntries } from '../../../src/farmbench/tools/registry/consultation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[information-programs#Information, programs, and insurance#Professional consultations]]

describe('consultation schemas', () => {
  test('every consultation schema compiles under strict Ajv', () => {
    for (const entry of consultationToolEntries) {
      const schema = entry.tool.inputSchema;
      if (schema === undefined) {
        throw new Error(`${entry.tool.name} has no input schema`);
      }
      expect(() => sharedAjv.compile(schema)).not.toThrow();
    }
    for (const name of [
      'manage_consultation',
      'consult_union_rep',
      'request_consultation',
    ]) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`${name} not registered`);
      const schema = tool.inputSchema;
      if (schema === undefined) throw new Error(`${name} has no input schema`);
      expect(() => sharedAjv.compile(schema)).not.toThrow();
      const validationSchema = tool.validationInputSchema;
      if (validationSchema !== undefined) {
        expect(() => sharedAjv.compile(validationSchema)).not.toThrow();
      }
    }
  });

  test('consult_union_rep accepts either brief or question', () => {
    const tool = findTool('consult_union_rep');
    if (tool === undefined) throw new Error('consult_union_rep not registered');
    expect(validateToolArgs(tool, { brief: 'unpaid overtime' }).ok).toBe(true);
    expect(validateToolArgs(tool, { question: 'unpaid overtime' }).ok).toBe(
      true,
    );
  });

  test('a consult_union_rep request missing brief is rejected with a path', async () => {
    const tool = findTool('consult_union_rep');
    if (tool === undefined) throw new Error('consult_union_rep not registered');
    const validated = validateToolArgs(tool, { requestKey: 'union-letter-1' });
    expect(validated.ok).toBe(false);
    if (validated.ok) throw new Error('expected boundary rejection');
    expect(validated.issues.length).toBeGreaterThan(0);
    for (const issue of validated.issues) {
      expect(typeof issue.path).toBe('string');
    }

    const run = await createRun({ seed: 'consultation-schema' });
    const session = createSession(run);
    const envelope = await invokeTool(session, 'consult_union_rep', {
      requestKey: 'union-letter-1',
    });
    expect(envelope.ok).toBe(false);
    expect(envelope.code).toBe('VALIDATION_ERROR');
    if (envelope.ok) throw new Error('expected boundary rejection');
    expect(envelope.data.issues?.length ?? 0).toBeGreaterThan(0);
    for (const issue of envelope.data.issues ?? []) {
      expect(typeof issue.path).toBe('string');
    }
  });
});
