# 2. Drift detection

## What works

`src/farmbench/validity/bundles.ts#detectAdapterDrift` validates both
provenance records and compares provider, model key, settings (model settings
JSON, engine build hash, CLI runner identity), `rulesHash`, `catalogHash`,
`scoringHash`, `rulesetId`, `livestockDetail` and `spatialCellM`, setting
`requiresNewEntry` when any changes.

Live caller chain (verified by `rg`):

- `src/farmbench/validity/bundles.ts#detectAdapterDrift` ←
  `src/farmbench/validity/bundles.ts#assertSameAdapterEntry` ←
  `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` ←
  `src/farmbench/validity/gates.ts#evaluateDisclosure` (V12, conditional) ←
  `src/farmbench/validity/gates.ts#evaluateValidityGates`.

Independently, the season report path enforces adapter identity with
`src/farmbench/season/reports.ts#assertNoAdapterDrift` (line 300), called from
`src/farmbench/season/reports.ts#buildSeasonLeaderboard` (line 263), hashing
`provider`, `modelKey`, `promptTemplateHash`, `modelSettings`, `stance`,
`inspectionProbability` and `runConfigIdentity` (which carries the rules,
catalog, scoring and horizon knobs).

## Runtime probe (direct module, fresh provenance)

```
drift_rules true
drift_scoring true
drift_same false
assertSameAdapterEntry_rules THREW adapter drift requires a separate leaderboard entry
```

## What is weak

- `detectAdapterDrift` itself is only reached through V12's adapter branch
  (`evaluateDisclosureGate(input, first, second, adapter)`), which requires
  disclosure evidence to be supplied; it is not on the unconditional report
  path. The report path uses a separate identity hash rather than
  `detectAdapterDrift`, so the two checks can diverge if a new provenance field
  is added to one but not the other.
- `src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection` exists but
  is not used by the report path.

## Status

- Evidence class: `runtime-probed` + `source-verified` (live callers present).
- Outcome: drift detection works; report path has its own equivalent check.
