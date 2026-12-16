# Stage 5 - Coverage check

## Comparing observing knobs to evidence sections

- All five documented run knobs: covered (gates.ts:723-734).
- Seed set: covered by `seedSetHash` per model and `committedSeedSetHash`.
- Start state / prompt / rules / tools / settings: covered as hashes, compared
  across models only.
- Difficulty / observability / perturbation: **not independently recomputed**.
  `FairnessAttemptInput` (gates.ts:67-72) carries only `modelKey`, `seed`,
  `inspectionProbability`, `stance`, so
  `fairnessRecomputationFromAttempts` (evidence.ts:193-212) can only check
  inspection and stance. `evaluateFairness` (gates.ts:768-785) likewise checks
  only those two against the recomputation.

## Consequence

A submitted V1 section that claims `difficulty: 'standard'`,
`observability: 'full'`, `perturbation: 'baseline'` for every model passes even
when the underlying manifests were produced under `stress`/`missing`/`renamed`.
The cross-model equality check proves the rows agree with each other, not with
the run.

## Also uncovered

Session span and prompt-budget knobs are not in the evidence at all; they reach
the model through the conversation and trimming (providers/session.ts), so a
season run with `--session-span 365` and one with the 1-day default can share
every pinned field except the opaque `settingsHash`.
