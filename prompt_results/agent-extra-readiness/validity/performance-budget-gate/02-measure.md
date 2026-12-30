# 02 — Measure

## Scope

Run the performance suite on a fixed-seed season; are `PERFORMANCE_BUDGETS`
labels exercised?

## Source trace

`runPerformanceSuite` (`src/farmbench/validity/performance.ts:172`) exercises all
six `PERFORMANCE_BUDGETS` labels:

| Label | Budget | Measurement |
|---|---:|---|
| `catalog_load` | 2,000 ms | `loadCatalogBundle()` |
| `tick` | 50 ms (provisional) | `endPhase(baseRun)` |
| `observation` | 25 ms | `buildObservation(run.state)` |
| `scoring` | 50 ms | `scoreFarmRun(run.state, run.state)` |
| `dispatch_round` | 100 ms | one `invokeTool(session, 'get_observation')` |
| `provider_day` | 120,000 ms | `runProviderDay(...)` with `ScriptedProvider([])` |

The suite uses internal seeds (`'performance'` for `createRun` and
`'performance-profile'` for the profile), and takes no seed option; it cannot be
attached to an operator's `--seed 1` season. It is deterministic but not
operator-seedable.

## Runtime probe

`runPerformanceSuite()` on Bun 1.5.0:

```json
{
  "suitePass": false,
  "checks": [
    { "label": "catalog_load",  "elapsedMs": 306,   "maxMs": 2000,  "pass": true,  "provisional": null },
    { "label": "tick",          "elapsedMs": 3505,  "maxMs": 50,    "pass": false, "provisional": true },
    { "label": "observation",   "elapsedMs": 8,     "maxMs": 25,    "pass": true,  "provisional": null },
    { "label": "scoring",       "elapsedMs": 1,     "maxMs": 50,    "pass": true,  "provisional": null },
    { "label": "dispatch_round","elapsedMs": 17,    "maxMs": 100,   "pass": true,  "provisional": null },
    { "label": "provider_day",  "elapsedMs": 17261, "maxMs": 120000,"pass": true,  "provisional": null }
  ],
  "failures": ["tick: 3505ms > 50ms"]
}
```

All six labels are genuinely exercised. The `tick` label is 67–70× over its
published 50 ms budget and marks the whole suite failed. The full
`bun run validity:gates -- --self-check` completed with exit 1 (`pass:false`,
`harnessPass:false`, `releasePublishable:false`) solely because of the budget
suite's `tick: 3360ms > 50ms`; the committed-baseline parity check passed. Because
`runCollection` folds `performance.pass` into `publishable`
(`scripts/validity-gates.ts:708–712`), this single provisional budget makes the
collection/release path report `publishable: false` on this environment.

## Live callers

- `scripts/validity-gates.ts#runSelfCheck` (`:382`) — `--self-check`.
- `scripts/validity-gates.ts#runCollection` (`:699`) — `--collect`, which is the
  `validity-gates` step in `RELEASE_COMMANDS` (`scripts/release.ts:144–160`).
- Tests: `tests/unit/validity/recompute.test.ts:274`.

`--self-check` is **not** in `RELEASE_COMMANDS`, but the same budget suite is
also run by `--collect`, contrary to the stale "only under `--self-check`"
assumption.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **labels exercised; suite currently fails on `tick`; no seed knob.**
