# Stage: configuration and comparability

How ruleset, spatial and livestock-detail settings are selected, and whether
standard runs stay comparable. Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Partial | spatial/livestock options exist; no ruleset selector |
| Reachable | Partial | `spatial` override honored; `livestockDetail` ignored |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | No for livestock detail | `resolveRunConfig` hardcodes `individual` |
| Observable | Partial | runConfig persisted on state |
| Settled/durable | Yes | `runConfig` stored on `FarmState` |
| Repeatable | Yes | deterministic resolution |

## Trace

- **Tool/schema:** `CreateRunOptions` accepts `spatial` and `livestockDetail`
  and `createRun` forwards both into `resolveRunConfig`
  (`src/farmbench/engine/facade.ts:151-156`).
- **Registration/availability:** `resolveSpatialConfig`
  (`src/farmbench/engine/run-config.ts:119`) validates `cellM ∈ {1,5,10}` and
  defaults to `SPATIAL_DEFAULTS = { cellM: 1, zonesEnabled: true, gridEnabled: true }`
  (`:89-93`). `resolveLivestockDetail`
  (`src/farmbench/engine/run-config.ts:135`) validates `herd|cohort|individual`
  and defaults to `individual`.
- **Handler:** `resolveRunConfig` (`:210`) returns
  `rulesetId: 'realism_v1'` (`:241`) and `livestock: { detail: 'individual' }`
  (`:243`). It never reads `selection.livestockDetail`.
- **Engine mutation:** `mergeRunConfig` (`src/farmbench/engine/facade.ts:231`)
  can override with a full `RunConfigState`, but the per-call
  `livestockDetail` option is not part of that merge.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** `applyRunConfigToState`
  (`run-config.ts:413`) writes `runConfig` onto state; `createRun` asserts
  invariants afterward (`facade.ts:218`).
- **Observation/alert:** `RunConfigState` is visible in observations/status.
- **Ledger/NAV:** difficulty affects starting capital and parcel quality
  (`FALLBACK_PARCEL_QUALITY`, `:160-164`), never scoring.
- **Source symbol file:line:** see above.
- **Evidence class:** source-verified.

## Notes

- There is no `parseRulesetId`, `STANDARD_SPATIAL` or `REALISM_SPATIAL` in the
  tree (grep across `src` returned none). A `standard` ruleset is no longer
  selectable via configuration; only the spatial `zonesEnabled/gridEnabled`
  flags can produce a no-grid path, and `rulesetId` stays `realism_v1`.
- `resolveLivestockDetail` has no caller anywhere in `src`.
