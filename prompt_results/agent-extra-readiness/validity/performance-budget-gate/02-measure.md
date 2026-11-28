# Stage 2 — Measure (fixed-seed suite)

Verdict: works. Evidence: source-verified + runtime-probed.

`scripts/validity-gates.ts#runSelfCheck:277` calls `performance.ts#runPerformanceSuite:154-192`, which measures catalog_load, tick, observation, scoring, dispatch_round and provider_day with one warmup and the median of four `performance.now()` samples (`measureBudget`/`measureBudgetAsync:85-116`). The suite uses fixed seeds `performance` / `performance-scripted` and a scripted provider — no live model.

Probe (`--self-check --pretty`, 2026-11-28): all 6 checks pass — `catalog_load 143/2000`, `tick 4/50`, `observation 4/25`, `scoring 1/50`, `dispatch_round 8/100`, `provider_day 67/120000` ms. `PERFORMANCE_BUDGETS` labels are exercised.

Gap: realism-heavy labels (grid, persistence, archive) are not in this suite — see `04-baseline-compare.md` and P14-F3.
