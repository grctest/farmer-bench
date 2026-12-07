# Stage 3: Spatial resolution

Drive `resolveSpatialConfig` with explicit standard flags: is the result identical to the
implicit standard default?

| Gate | Status |
| --- | --- |
| Exposed | Yes (`resolveSpatialConfig`) |
| Reachable | Yes |
| Executed | Source-verified |
| Effective | Yes |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `run-config.ts:119`.
- Handler: `resolveSpatialConfig(undefined)` returns `{cellM: 1, zonesEnabled: true,
  gridEnabled: true}` copied from `SPATIAL_DEFAULTS` (`:122-130`). An override merges field
  by field, so `{}` is identical to no argument and `{cellM: 1}` is identical to the default.
  Only `cellM` is range-checked (1/5/10).
- Engine mutation: none (pure).
- Scheduler/Night caller: `resolveRunConfig` (`:214`).
- Persisted state/invariants: result is stored in `runConfig.spatial`.
- Observation/alert: surfaced through run settings.
- Ledger/NAV: indirect.
- Source symbol: `run-config.ts:119`.
- Evidence class: source-verified.

There is no `STANDARD_SPATIAL` constant; `SPATIAL_DEFAULTS` is already the standard value, so
"explicit standard" and "implicit default" are the same object shape by construction.
