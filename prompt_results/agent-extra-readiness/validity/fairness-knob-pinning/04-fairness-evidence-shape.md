# Stage 4 - Fairness evidence shape

## Shape (source-verified, gates.ts:51-64, 229-234)

`FairnessModelEvidence` carries exactly eleven pinned values per model:
`modelKey`, `seedSetHash`, `startStateHash`, `promptHash`, `rulesHash`,
`toolsHash`, `settingsHash`, `inspectionProbability`, `stance`, `difficulty`,
`observability`, `perturbation` (twelve counting modelKey). The V1 section adds
one shared `committedSeedSetHash` plus optional `committedRulesHash` and
`committedScoringHash`.

## Does it enumerate knobs with exact pinned values?

Yes for the declared fields: `evaluateFairness` (gates.ts:702-715) builds a
`mismatches` list by comparing every field against `models[0]`, and
`knobsPresent` rejects any null knob. There is no "truthy" or default fallback:
a model that ran under different perturbation is a mismatch.

## Gaps in the shape

- No field for provider identity or model settings JSON; two attempts from
  different providers under the same model key cannot be distinguished here
  (leaderboard grouping elsewhere uses provider+modelKey).
- `observability` and `perturbation` are bare strings, not the published
  unions, so an invented value still "pins".
- No field binds the evidence to the attempt manifests it describes (run ids),
  so the same rows can be reused for a different season.
