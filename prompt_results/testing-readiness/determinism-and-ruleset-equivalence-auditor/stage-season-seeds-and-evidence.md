# Stage: season seeds and validity evidence

Docs: `lat.md/season-workflows.md`, `lat.md/validity.md`,
`lat.md/validity-evidence.md`, `lat.md/scoring.md#Rankability and validity gates`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `planSeasonAttempts`, `assertCommonSeasonSeedSet` |
| Reachable | Yes | season CLI |
| Executed | Yes | `season/cli.ts:161` |
| Effective | Yes | deterministic replicate seeds |
| Observable | Yes | attempt manifests |
| Settled/durable | Yes | sealed manifests |
| Repeatable/economical | Yes | |

## Per-stage trace

- **Seed set:** `planSeasonAttempts` expands model x seed x run in stable
  order and derives each attempt seed via `effectiveSeedFor`
  (`season/manager.ts:118-152`). `effectiveSeedFor` preserves run 1 and
  appends `:replicate:<n>` otherwise (`:158-164`).
- **No reseed:** `assertCommonSeasonSeedSet` rejects any reseed, reroll or
  reorder of a committed set (`season/manager.ts:167-182`).
- **Evidence harnesses:** `validity/metamorphic.ts` (`METAMORPHIC_RELATIONS`,
  `runMetamorphicSuite`, `assertMetamorphicCoverage`),
  `validity/nightly-harness.ts` (`generateHarnessSeeds`,
  `runRandomizedExamples`, `buildNightlyArtifact`) and `validity/gates.ts`
  (`evaluateValidityGates`, `validityReleaseReport`) exist and are wired to
  the evidence collector.
- **Version pins:** `version.ts` publishes `VERSION`, `ENGINE_VERSION` and
  `SCHEMA_VERSION = 1`; `SCORE` policy hash is `SCORING_POLICY_HASH` in
  `scoring.ts`.
- **Source symbol:** `src/farmbench/season/manager.ts#assertCommonSeasonSeedSet`,
  `src/farmbench/validity/metamorphic.ts#runMetamorphicSuite`.
- **Evidence class:** source-verified (no harness was re-run).

## Notes

Metamorphic and nightly results were not re-executed in this audit (no
runtime probe authorized); only their presence and wiring were verified.
