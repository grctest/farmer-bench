# Stage: config in provenance

## Claim under test

"Every behaviour-affecting flag is reflected in the run manifest or a forced separate
comparison row."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `ResultProvenanceSchema` declares optional `stance`, `inspectionProbability`, `difficulty`, `observability`, `perturbation`, `rulesetId`, `livestockDetail`, `spatialCellM` (`src/farmbench/runner/results.ts:190-237`). |
| Registration/availability | `buildResultProvenance` (`results.ts:563-593`). |
| Handler | The builder accepts the optional fields as input (`results.ts:551-558`) but writes them hardcoded (`results.ts:589-591`). |
| Engine mutation | `resolveRunConfig` stamps `livestock: { detail: 'individual' }` and validates cellM 1/5/10 (`src/farmbench/engine/run-config.ts:243`, `122-127`). |
| Scheduler/Night caller | N/A. |
| Persisted state/invariants | `runConfig` lives in state and is validated by `invariants-advanced-systems.ts`. |
| Observation/alert | No alert on mismatch between state config and provenance. |
| Ledger/NAV | N/A. |
| Source symbol | `src/farmbench/runner/results.ts#buildResultProvenance`; `src/farmbench/engine/run-config.ts#resolveRunConfig`. |
| Evidence class | source-verified |

## Trace

The caller may pass `livestockDetail: 'individual'` and `spatialCellM: 5`, but the emitted
provenance is always:

```ts
rulesetId: 'realism_v1',
livestockDetail: 'cohort',
spatialCellM: 1,
```

So a 5 m-grid, individual-animal run is published as a 1 m-grid, cohort run. The
manifest has a parallel issue: `writeRunManifest` hardcodes `rulesetId: 'realism_v1'` and
records no cell size or livestock detail (`src/farmbench/persistence/run-manifest.ts:60-73`).

## Verdict

**Not functional.** Behaviour-affecting fields are present in the schema but discarded.

## Note on ruleset

`RulesetId` is currently just `'realism_v1'` (`src/farmbench/engine/state/advanced-systems-state.ts:15`), so the ruleset hardcode is presently harmless; the cell-size and livestock-detail hardcodes are not.
