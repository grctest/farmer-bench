/** Orientation probe: read the committed reference artifact and enumerate the fields a farmer must recompute. */
import {
  parseReferenceArtifact,
  readReferenceArtifact,
  PUBLISHED_PROFITABILITY_FLOOR_CENTS,
} from '../../../../../scripts/reference-year-common.ts';

const artifact = readReferenceArtifact();
const attempts = artifact['attempts'] as Record<string, unknown>[];
const expectedFields = [
  'finalHash',
  'outcome',
  'openingNavCents',
  'terminalNavCents',
  'profitCents',
  'profitable',
  'harvestedCropLots',
] as const;

const orientation = {
  artifactPath: 'docs/reference/scripted-year-baseline.json',
  topLevelFields: Object.keys(artifact).sort(),
  attemptCount: attempts.length,
  attemptSeeds: attempts.map((entry) => entry['seed']),
  attemptFields: attempts.length > 0 ? Object.keys(attempts[0] as object).sort() : [],
  requiredFieldPresence: expectedFields.map((field) => ({
    field,
    presentInAllAttempts: attempts.every((entry) => field in entry),
    values: attempts.map((entry) => ({ seed: entry['seed'], value: entry[field] })),
  })),
  floorCents: PUBLISHED_PROFITABILITY_FLOOR_CENTS,
  seal: artifact['artifactHash'],
  ruleset: artifact['ruleset'],
  days: artifact['days'],
  years: artifact['years'],
};

console.log(JSON.stringify(orientation, null, 2));

// Artifact validation probes: malformed inputs must be rejected rather than trusted.
const valid = readReferenceArtifact();
const mutations: { name: string; run: () => unknown }[] = [
  {
    name: 'duplicate-seed',
    run: () =>
      parseReferenceArtifact({
        ...valid,
        seeds: ['1', '1', '3'],
      }),
  },
  {
    name: 'bad-seal',
    run: () => parseReferenceArtifact({ ...valid, artifactHash: 'not-the-hash' }),
  },
  {
    name: 'missing-finalHash',
    run: () => {
      const attemptsCopy = (valid['attempts'] as Record<string, unknown>[]).map((entry) => ({ ...entry }));
      delete attemptsCopy[0]?.['finalHash'];
      return parseReferenceArtifact({ ...valid, attempts: attemptsCopy });
    },
  },
];
const validationResults = mutations.map(({ name, run }) => {
  try {
    run();
    return { name, rejected: false, error: null };
  } catch (error) {
    return {
      name,
      rejected: true,
      error: error instanceof Error ? error.message : String(error),
    };
  }
});
console.log(JSON.stringify({ validationResults }, null, 2));
