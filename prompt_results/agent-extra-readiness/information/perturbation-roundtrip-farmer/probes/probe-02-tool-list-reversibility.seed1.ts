/**
 * Seed-1 probe: verify perturbedToolList/translatePerturbedCall are exact and
 * reversible against the live registry, and that applyPromptPerturbation /
 * buildDayPrompt only affect prompt text.
 *
 * Run: bun probe-02-tool-list-reversibility.seed1.ts
 */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, availableTools } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/session.ts';
import {
  applyPromptPerturbation,
  canonicalToolName,
  perturbedToolList,
  perturbedToolName,
  translatePerturbedCall,
} from '../../../../../src/farmbench/runner/perturbation.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const names = [...availableTools(session)];

const nonReversible = names.filter(
  (name) => canonicalToolName(perturbedToolName(name, 'renamed'), 'renamed') !== name,
);
const renamed = perturbedToolList(names, 'renamed');
const collisions = renamed.filter((name, i) => names.includes(name) || renamed.indexOf(name) !== i);
const suffixInCanonical = names.filter((name) => name.endsWith('_v2'));

const samplePrompt = [
  'Available tools: order_input, get_observation, plant_field.',
  'Observation: {"alerts":[{"enablingTool":"repair_machine"}]}',
].join('\n');
const renamedPrompt = applyPromptPerturbation(samplePrompt, 'renamed');
const promptLines = samplePrompt.split('\n');
const renamedLines = renamedPrompt.split('\n');

const beforeHash = snapshot(session.run).stateHash;
const { prompt, window } = buildDayPrompt(session, 0, 20_000, 'none', [], {
  perturbation: 'renamed',
  includeToolSignatures: true,
});
const afterHash = snapshot(session.run).stateHash;

const translated = translatePerturbedCall(
  {
    name: perturbedToolName('order_input', 'renamed'),
    args: { product: 'seed-corn_early', quantity: 100, nested: { fieldId: 'F-001' } },
    callId: 'call-1',
  },
  'renamed',
);

const aliasLeaks = prompt
  .split('\n')
  .filter((line) => line.includes('_v2') && !line.startsWith('Available tools:'));
const canonicalMentions = ['order_input', 'plant_field', 'get_observation', 'repair_machine'].map(
  (name) => ({ name, present: prompt.includes(name) }),
);

console.log(
  JSON.stringify(
    {
      seed: '1',
      toolCount: names.length,
      nonReversible,
      collisions,
      suffixInCanonical,
      perturbedPreservesLength: renamed.length === names.length,
      promptLineCount: promptLines.length,
      renamedLineCount: renamedLines.length,
      applyPromptPerturbationChangesOnlyToolLine:
        renamedLines.length === promptLines.length &&
        renamedLines.slice(1).every((line, i) => line === promptLines[i + 1]),
      renamedPromptLine: renamedLines[0],
      buildDayPromptStateUnchanged: beforeHash === afterHash,
      buildDayPromptWindowPerturbation: window.perturbation,
      buildDayPromptContainsRenamedGetObservation: prompt.includes('get_observation_v2'),
      aliasLeaksBeyondAvailableLine: aliasLeaks,
      canonicalMentions,
      translateExact: {
        name: translated.name,
        args: translated.args,
        callId: translated.callId,
      },
    },
    null,
    2,
  ),
);
