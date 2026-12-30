# 01 — Orientation

## Scope

Read the calibration/performance and profile docs; does the agent see the
budgets and committed baseline?

## What the docs promise

`lat.md/validity.md#Calibration and performance` publishes:

- `PERFORMANCE_BUDGETS` — six wall-clock limits: tick 50 ms, observation 25 ms,
  dispatch_round 100 ms, provider_day 120,000 ms, catalog_load 2,000 ms,
  scoring 50 ms (`src/farmbench/validity/performance.ts:42`).
- `PERFORMANCE_BASELINE` — seven p95 expectations with
  `toleranceMultiplier: 3` (`src/farmbench/validity/performance.ts:678`).
- The narrative states the tick number is a "provisional guardrail rather than
  an achieved time" and that "the measurement is a bench read, not a gate"
  (`lat.md/validity.md:41`).

`lat.md/validity.md#Performance profile evidence` promises that
`comparePerformanceProfile` judges p95 against the committed baseline, and that
the parity verdict is "a release-gate input: ... `validity-gates.ts` includes
it in `publishable`" (`lat.md/validity.md:61`).

## What the code and agent surface actually expose

- **No gameplay tool or observation carries performance budgets or the
  committed baseline.** `createRun({seed: "1"})` + `invokeTool(session, "get_validity_status")`
  returns exactly `gateIds`, `strictGateIds`, `schemaRollout`, `authority`,
  `catalogProvenance`, and `publicationCommand`. A substring check for
  `performance` or `budget` on the payload is `false` (runtime probe).
- `src/farmbench/tools/registry/observe.ts:385` defines `get_validity_status`;
  it hard-codes the V1–V13 ids and omits `PERFORMANCE_BUDGETS` and
  `PERFORMANCE_BASELINE` entirely.
- No other tool mentions performance budgets: a registry search for
  `performance_budget`, `performance profile`, `PERFORMANCE_BASELINE` returns
  nothing (`get_worker_performance` and `get_forecast_calibration` are unrelated).
- The agent can only find the budgets in repository documentation
  (`lat.md/validity.md`) or by running the developer CLI
  (`bun run validity:gates -- --self-check` / `--profile`).

## Documentation vs code drift

- `lat.md/validity.md:25` says `measureBudget` and `checkBudget` "compare
  warmup/median samples with `PERFORMANCE_BASELINE`". In code they compare with
  `PERFORMANCE_BUDGETS` (`src/farmbench/validity/performance.ts:77–130`);
  `PERFORMANCE_BASELINE` is only consumed by `comparePerformanceProfile*`.
- `lat.md/validity.md:41` calls the tick measurement "a bench read, not a gate",
  but `runCollection` folds `performance.pass` into its `publishable` field
  (`scripts/validity-gates.ts:708–712`), so the budget suite is now a collection
  gate even though it is not a named V1–V13 gate.

## Status

- Evidence class: `runtime-probed` (seed-1 dispatcher probe) + `source-verified`
- Outcome: **partially exposed** — the gate machinery exists in developer
  scripts, but an AI farmer sees none of the budgets or baseline through the
  public tool surface. See findings F-05, F-07.
