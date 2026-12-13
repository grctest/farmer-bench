# Gate 10 - Repeatable and economical

**Verdict: Partially functional.** Determinism and fail-safe guards are source-supported; a second batch is representable without harness faults. Economics are **not verifiable** without an authorized runtime run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | A 4-6 month finishing batch, then a second batch (`buy_livestock` again or a new herd id after zero head) |
| Registration/availability predicate | `resolveRunConfig` once per run (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Handler | `createLivestockSystem` per tick; `createRun` (`src/farmbench/engine/facade.ts#createRun`) |
| Engine mutation | Plain `FarmState` JSON; no external I/O in the tick |
| Scheduler/Night caller | Fixed phase pipeline (`clock.ts#advancePhase`) |
| Persisted state | Entire `FarmState`; deterministic seeds from `systemSeed(context)` |
| Observation/alert | Same readouts in batch two |
| Recovery action | Terminal zero-head herd can be replaced by a new purchase id |
| Buyer/disposal gate | Same gate in both batches |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` (`scoring.ts`) |
| Exact source symbol | `createLivestockSystem` (`livestock.ts:368`), `advancePhase` (`clock.ts:107`), `computeNav` (`scoring.ts:1063`) |
| Evidence class | source-verified (repeatability); **not re-probed** (runtime, economics) |

## Repeatability

- All draws are seed/stream/day/phase-addressed (`src/farmbench/core/rng.ts#uniform`, `rngPhaseCoordinate`); per-head draws sort ids first (`livestock-cohorts.ts#headDraw`). No wall clock or provider is read.
- Invalid inputs throw before mutation (`livestock.ts#updateLivestock:209-246`); capacity, cash and gate refusals return before state changes.
- Zero head is terminal: `removeHeadAndValue` empties cohorts/individuals and value (`livestock-value.ts:260-265`).

## Economics

Purchase is 120,000 cents/head, feed is 10 kg/head/day, and the carcass pays `weightLb * 0.62 * graded-carcass price * gradeMultiplier` (`markets.ts:1670-1685`). A finishing margin therefore depends on purchase weight, gain, FCR, grade, yardage and late-sale timing. That is a runtime question and **no runtime claim is made**. Support cost (tick, observation, queue planning) is separate from the economic result.
