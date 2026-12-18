# Gate 10 - Repeatable and economical

**Verdict: Not verifiable (no runtime authorized); source-reasoned repeatability expected, economic result partial**

No 730-day run, second cycle or seed 2/3 run was executed. The source shows deterministic, seed-addressed draws and absolute cross-year coordinates, so a repeat is expected to be bit-identical and a 730-day run is expected to terminate. The *consequence* does not bound: a single infection can keep a herd quarantined for the rest of any horizon (F-04-04), and a material episode blocks permanently (F-04-05).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Same as gates 1-9; `end_day` / `advance_one_day` for horizon travel |
| Registration and availability predicate | Clock tools are phase-gated; livestock tools require the livestock domain |
| Handler | `src/farmbench/tools/registry/clock.ts#clockToolEntries`; `src/farmbench/runner/phase-controller.ts#parseSleepRequest`; all livestock handlers above |
| Engine mutation | `src/farmbench/engine/clock.ts#advanceClock` rolls day 365 into the next year; no contagion state is reset at rollover |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/livestock.ts#createLivestockSystem` |
| Persisted state | All absolute-tick/ordinal fields survive 730 days: `treatments.startedTick`, `disease.daysRemaining`, `quarantineUntilDay`, `milkHoldUntilTick`, `lotHoldUntilTick`, `healthEpisodes.startedYearIndex`, apiary `honeyWithdrawalUntilTick` |
| Observation/alert | Repeated per-Night notices are deduplicated by stable ids (`uniqueNoticeId`) so a long run does not mint suffixed twins for the same event key |
| Recovery action | Same as gate 7 |
| Buyer/disposal gate | Same as gate 8 |
| Ledger/NAV settlement | Bounded 512-key disposal set, once-keyed fines, processor day keys; no unbounded per-night growth found in the traced paths |
| Exact source symbol | `src/farmbench/core/rng.ts#uniform`, `#rngPhaseCoordinate`; `src/farmbench/core/calendar.ts#absoluteRunDay`; `src/farmbench/engine/clock.ts#advanceClock` |
| Evidence class | source-verified for determinism arithmetic; **runtime-probed: none** |

## Proof

- **Determinism**: every contagion draw is `uniform(seed, stream, day, rngPhaseCoordinate(yearIndex, phase, type, id), index)` with sorted or indexed inputs, so the same seed and calls replay bit-identically. Pen SEIR sorts animals by id; neighbour pressure iterates `state.livestock` in array order with a source index.
- **Cross-year arithmetic**: `absoluteRunDay` is zero-based `yearIndex*365 + day - 1`; treatment and hold fields are compared on absolute ticks/ordinals, so seeds 2/3 and 730 days need no special-case reset.
- **No harness fault found statically** in the traced paths: bounded arrays, safe-integer guards (`assertSafeInteger` in NAV), caps on episodes (64), movements (256), notices and settlement keys (512), and no unbounded loop over caller input.
- **Economic result**: a 730-day run with a single infection would leave the herd quarantined on day 730 under F-04-04; the material episode would still be active; the clinical flag could still be set. That is not "terminates with a clean consequence", even if the harness terminates.
- **Second cycle**: a new herd bought after a permanent block inherits no farm-level episode (F-04-05), so a second cycle can look clean while the first stays stranded - the economics do not reconcile across cycles.

## Gate-specific regressions

- Positive: run seed 1 twice with the same calls -> identical terminal state hash; run seeds 1/2/3 -> different weather/market draws but the same contagion rule outcomes for the same forced state.
- Negative: a 730-day run with a forced infection on day 1 must end the episode at its calibrated day count, not on day 730 (currently fails).
- Not executed: no seed, cycle or horizon run was authorized, so this gate is reported as not verifiable rather than passed.
