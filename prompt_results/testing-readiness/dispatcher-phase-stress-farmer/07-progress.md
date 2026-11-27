# 07 — Progress under heavy call volume

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt expectation: despite saturating budgets, useful work completes and the year ends normally; every dispatched phase commits.

## Observed implementation

- `src/farmbench/engine/facade.ts:268-285` — `endPhase` asserts no catalog references leak (`:274`), resolves a cached default system set keyed by catalog hash/competitors/ruleset (`:275-277`), and builds standard system options (`:278-285`).
- `src/farmbench/engine/tick.ts:80-105` — `runTick` advances the clock, runs systems in canonical order and asserts state invariants (`:102-104`).
- `src/farmbench/runner/dispatcher.ts:843-851` — `closePhaseAtRoundLimit` ensures a budget-exhausted phase still closes with a wrapped result.
- `src/farmbench/runner/dispatcher.ts:1315-1317` — bankruptcy stops the end-day cascade instead of spinning.
- `src/farmbench/engine/clock.ts:82-96` — tick→clock reconstruction keeps day/year continuity.

## Assessment

The commit path is single-authority (`endPhase` → `runTick` → invariants). No probe drove a saturated phase to year end, so "useful work completes" is source-verified only.
