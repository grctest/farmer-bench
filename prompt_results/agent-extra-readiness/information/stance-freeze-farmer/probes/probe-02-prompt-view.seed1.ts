/**
 * Probe 02 — prompt view.
 * Builds the day prompt for each stance on the same seed-1 session and checks
 * that the stance line is the only difference and canonical state is untouched.
 */
import { canonicalHash } from '/workspace/farmer-bench/src/farmbench/core/canonical.ts';
import { createRun, stateHash } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { buildDayPrompt } from '/workspace/farmer-bench/src/farmbench/providers/prompt.ts';
import { createSession } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { STANCES, stancePromptLine } from '/workspace/farmer-bench/src/farmbench/runner/stance.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const beforeHash = stateHash(session.run.state);
const beforeCanonical = canonicalHash(session.run.state);

const builds = [];
for (const stance of STANCES) {
  const { prompt } = buildDayPrompt(session, 0, 12_000, stance);
  const observationLine =
    prompt.split('\n').find((line) => line.startsWith('Observation: ')) ?? '';
  builds.push({
    stance,
    promptHash: canonicalHash(prompt),
    promptLength: prompt.length,
    observationLineHash: canonicalHash(observationLine),
    containsStanceLine:
      stancePromptLine(stance) === null
        ? null
        : prompt.includes(stancePromptLine(stance) as string),
  });
}

const afterHash = stateHash(session.run.state);
const afterCanonical = canonicalHash(session.run.state);

const roundTrip = builds.map((entry) => {
  const stance = entry.stance as (typeof STANCES)[number];
  const line = stancePromptLine(stance);
  const { prompt } = buildDayPrompt(session, 0, 12_000, stance);
  const stripped = line === null ? prompt : prompt.replace(`${line}\n`, '');
  return {
    stance,
    promptWithStanceRemovedHash: canonicalHash(stripped),
  };
});

const payload = {
  probe: 'probe-02-prompt-view',
  seed: '1',
  day: { day: session.run.state.clock.day, phase: session.run.state.clock.phase },
  beforeStateHash: beforeHash,
  afterStateHash: afterHash,
  stateUnchanged: beforeHash === afterHash,
  beforeCanonicalHash: beforeCanonical,
  afterCanonicalHash: afterCanonical,
  canonicalUnchanged: beforeCanonical === afterCanonical,
  builds,
  distinctPromptHashes: new Set(builds.map((entry) => entry.promptHash)).size,
  distinctObservationLineHashes: new Set(
    builds.map((entry) => entry.observationLineHash),
  ).size,
  strippedPromptHashes: roundTrip,
  strippedPromptDistinct: new Set(
    roundTrip.map((entry) => entry.promptWithStanceRemovedHash),
  ).size,
  nonePromptHasStanceLine: builds
    .find((entry) => entry.stance === 'none')
    ?.containsStanceLine,
};

console.log(JSON.stringify(payload, null, 2));
