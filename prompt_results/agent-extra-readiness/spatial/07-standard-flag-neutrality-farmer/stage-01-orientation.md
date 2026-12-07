# Stage 1: Orientation

Under a fixed seed, does the agent see the resolved ruleset and spatial flags, and can it
pass explicit standard flags through the public surface?

| Gate | Status |
| --- | --- |
| Exposed | Partially: ruleset and spatial config are visible; no standard flag exists |
| Reachable | n/a for standard flags |
| Executed | Source-verified |
| Effective | n/a |
| Observable | Yes (`runConfig`) |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: run creation accepts `RunConfigSelection` with an optional `spatial`
  (`run-config.ts`), not a standard/realism flag.
- Registration/availability: `facade.ts:153` forwards `options.spatial`;
  `facade.ts:192-194` stamps `cellM` into the run config.
- Handler: `resolveRunConfig` (`run-config.ts:210`).
- Engine mutation: config is stamped into state by `applyRunConfigToState`
  (`lat.md/architecture.md:23`).
- Scheduler/Night caller: not applicable to config resolution.
- Persisted state/invariants: `runConfig` is persisted; `invariants-advanced-systems.ts:408`
  validates `cellM`.
- Observation/alert: the observation carries run/settings surfaces
  (`engine/observe.ts#buildObservation`).
- Ledger/NAV: indirect.
- Source symbol: `run-config.ts:89`, `facade.ts:153`.
- Evidence class: source-verified.

There is no `STANDARD_SPATIAL` flag to pass; the agent can at most request `cellM` 1/5/10.
