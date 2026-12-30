/**
 * Seed-1 probe: inspect the prompt text under the renamed profile for
 * consistency of renamed tool names and to surface the truncated-list marker.
 *
 * Run: bun probe-03-prompt-surface.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/session.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const { prompt, window } = buildDayPrompt(session, 0, 20_000, 'none', [], {
  perturbation: 'renamed',
  includeToolSignatures: true,
});
const lines = prompt.split('\n');
const availableLine = lines.find((line) => line.startsWith('Available tools:')) ?? '';
const coreLine = lines.find((line) => line.startsWith('Core tool args:')) ?? '';
const toolLine = lines.find((line) => line.startsWith('Tools:')) ?? '';
const mentions = {
  get_observation_v2: prompt.includes('get_observation_v2'),
  get_observation_canonical: prompt.includes('get_observation') && !prompt.includes('get_observation_v2'),
  plant_field_canonical_in_core: coreLine.includes('plant_field('),
  plant_field_renamed_in_core: coreLine.includes('plant_field_v2('),
  repair_machine_canonical_in_template: prompt.includes('repair_machine'),
  repair_machine_renamed_in_template: prompt.includes('repair_machine_v2'),
};
const truncatedMarker = availableLine.slice(-80);

console.log(
  JSON.stringify(
    {
      seed: '1',
      phase: window.phase,
      perturbation: window.perturbation,
      availableLineTail: truncatedMarker,
      availableLineEndsWithRankedSuffixAfterV2: /_v2$/.test(availableLine.slice(-80)),
      corruptedMoreMarker: availableLine.includes('more in native schemas)_v2'),
      coreLineSample: coreLine.slice(0, 200),
      mentions,
    },
    null,
    2,
  ),
);
