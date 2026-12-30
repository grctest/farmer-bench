/** Independent recompute probe: re-run seed 1 through the scripted dispatcher and diff the committed attempt. */
import { runScriptedFarmYears } from '../../../../../src/farmbench/runner/scripted.ts';
import { readReferenceArtifact } from '../../../../../scripts/reference-year-common.ts';

const committed = readReferenceArtifact();
const attempts = committed['attempts'] as Record<string, unknown>[];
const recorded = attempts.find((entry) => entry['seed'] === '1');
if (recorded === undefined) throw new Error('committed artifact has no seed 1 attempt');

const result = await runScriptedFarmYears('1', 1, 'dispatcher', undefined, {
  allFields: true,
});

const recomputed = {
  seed: '1',
  outcome: result.score.outcome,
  openingNavCents: result.score.opening.total,
  terminalNavCents: result.score.terminal.total,
  profitCents: result.score.profitCents,
  profitable: result.score.profitable,
  harvestedCropLots: result.harvestedCropLots,
  finalHash: result.finalHash,
};

const fields = [
  'outcome',
  'openingNavCents',
  'terminalNavCents',
  'profitCents',
  'profitable',
  'harvestedCropLots',
  'finalHash',
] as const;

const comparison = fields.map((field) => ({
  field,
  committed: recorded[field],
  recomputed: recomputed[field],
  match: recorded[field] === recomputed[field],
}));

console.log(
  JSON.stringify(
    {
      seed: '1',
      years: 1,
      driver: 'dispatcher',
      allFields: true,
      allMatch: comparison.every((row) => row.match),
      comparison,
      ticks: result.ticks,
    },
    null,
    2,
  ),
);
