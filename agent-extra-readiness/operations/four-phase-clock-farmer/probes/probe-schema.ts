/**
 * Four-phase-clock farmer — probe D: clock tool schema exposure and arg validation.
 */
import { exportToolSchemas, findTool } from '../../../../src/farmbench/tools/registry.ts';
import { validateToolArgs } from '../../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { buildDayPrompt } from '../../../../src/farmbench/providers/prompt.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = { seed: '1' };
const schemas = exportToolSchemas() as readonly any[];
for (const name of ['end_phase', 'end_day', 'reflect']) {
  const schema = schemas.find((entry) => entry.name === name);
  const def = findTool(name);
  out[name] = {
    registered: def !== undefined,
    schemaPresent: schema !== undefined,
    schema: schema,
    argKeysFallback: fallbackArgKeysFor(name),
    hasWakeInDays: schema ? JSON.stringify(schema).includes('wake_in_days') : false,
    hasInterrupt: schema ? JSON.stringify(schema).includes('interrupt') : false,
    hasReflect: schema ? JSON.stringify(schema).includes('reflect') : false,
    validateWake: validateToolArgs(name, { wake_in_days: 5, interrupt: 'none' }),
    validateReflect: validateToolArgs(name, { reflect: true }),
  };
}
const run = await createRun({ seed: '1' });
const session = createSession(run);
const prompt = buildDayPrompt(session);
const text = typeof prompt.prompt === 'string' ? prompt.prompt : JSON.stringify(prompt);
out.prompt = {
  mentionsWakeInDays: text.includes('wake_in_days'),
  mentionsEndPhase: text.includes('end_phase'),
  mentionsEndDay: text.includes('end_day'),
  mentionsNight: /night/i.test(text),
  chars: text.length,
};
console.log(JSON.stringify(out, null, 2));
