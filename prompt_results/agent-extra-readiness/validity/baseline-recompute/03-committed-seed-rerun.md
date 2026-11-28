# Stage 03: Committed-seed rerun — does `--seed 1` reproduce?

Audit lens: baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth). This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`evaluateRecomputedBaselineReleaseGate` calls `runLifecycleDriver(driverId, seed, days)` for every committed row (`:260-264`) and `recomputeHeuristicNavs` re-runs the survivalist driver (`:307-310`) when no override callback is supplied. Both the strict gate and the emitter use this path ([S]). Live callers: `scripts/validity-gates.ts:310` (self-check `--baseline committed`) and `:544` (collect `--baseline <file>|committed`) ([S]).

## What is broken or missing for an AI agent

The recompute is real, but the committed gate still cannot pass: the recomputed survivalist NAV (15,075,711c) is **less than** the committed cash_out baseline (17,243,161c), so `evaluateBaselineReleaseGate` (`:226-230`) records `cash_out:1 heuristic 15075711c <= baseline 17243161c` ([R]: `selfcheck.json`, `collect.json`). `HEURISTIC_NAV_TOLERANCE_CENTS = 1` (`:104`) applies only to the heuristic, not the beatability inequality ([S]).

## How to fix it

Regenerate the committed sentinel with `scripts/baseline-emit.ts` and decide the intended contract: either lower the cash_out baseline below the survivalist heuristic, or declare cash_out non-binding for beatability. Add a `baseline:check` gate to `check` so a stale sentinel drifts the build ([S]).

## Evidence

`bun run validity:gates -- --self-check --baseline committed` → exit 1, `baselineGate.pass:false`, single failure `cash_out:1 heuristic 15075711c <= baseline 17243161c` ([R], `selfcheck.json`). Direct driver rerun reproduced all three values ([R]).

## Design references

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.
