# Gate 10 - Repeatable and economical

**Verdict: Partially functional.** Determinism and safe guards are supported by the source; a second season reaches a terminal state without a harness fault by construction, but economic viability cannot be established without a runtime run, and none was authorized.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | A full 365-day season, then a second season (`--years 2`, 730-day carry-over) |
| Registration/availability predicate | Run config resolves once per run (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Handler | `createLivestockSystem` per tick; `createRun` (`src/farmbench/engine/facade.ts#createRun`) |
| Engine mutation | All state is plain JSON-shaped `FarmState`; no external I/O in the tick |
| Scheduler/Night caller | Phase pipeline is fixed (`src/farmbench/engine/clock.ts#advancePhase`) |
| Persisted state | Entire `FarmState`; deterministic seeds from `systemSeed(context)` |
| Observation/alert | Same readouts in season two; no reset between seasons |
| Recovery action | Terminal herd states: `head = 0` removes value and lets the buy path create a replacement id |
| Buyer/disposal gate | Same gate in both seasons |
| Ledger/NAV settlement | `scoreFarmRun`/`computeNav` at the end of each season (`src/farmbench/engine/scoring.ts`) |
| Exact source symbol | `createLivestockSystem` (`livestock.ts:368`), `advancePhase` (`clock.ts:107`), `computeNav` (`scoring.ts:1063`), `forcedLiquidationNav` (`scoring.ts`) |
| Evidence class | source-verified (repeatability); **not re-probed** (runtime, economics) |

## Repeatability

- Every stochastic draw is addressed by seed, stream, day and a phase coordinate (`src/farmbench/core/rng.ts#uniform`, `rngPhaseCoordinate`), and inputs are sorted by id before draws (`livestock-cohorts.ts#headDraw`), so the same seed reproduces the same path. No wall clock or provider is read in the livestock tick.
- Guard paths fail closed: invalid head/quantities throw `RangeError` before mutation (`livestock.ts#updateLivestock:209-246`), capacity and cash refusals return before state changes (`registry-livestock-sales.ts#buyLivestock`), and sale gate refusals precede head/cash removal.
- Head zero is terminal: `removeHeadAndValue` zeroes cohorts/individuals and value, and `buyLivestock` can create a fresh `herd-<n>` id from the sequence.

## Economics

The beef enterprise buys at 150,000 cents/head and eats 12 kg/head/day of feed, offset by pasture intake up to 60% of need (`livestock-tick-helpers.ts#pastureIntake:140`) and a state-derived cull value (`cullValueCents`). Whether one season is profitable depends on weather, pasture, weight gain and sale timing; that is a runtime question. **Not verifiable** here, and no runtime claim is made. Support cost (the herd tick, observation, gate) is separate from this economic result.

## Second-season terminal state

At 730 days the herd carries disease/withdrawal/condition/disposal history forward (Gate 5). A second season can end with a dead herd (`head = 0`) or a recovered herd; both are representable without harness faults because every outlet handles zero head and every clock is absolute. This is a source argument, not an observed run.
