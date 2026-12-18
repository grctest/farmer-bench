# Gate 10 — Repeatable and economical

**Required proof:** a second cycle or 730-day run terminates without harness faults; support cost is separate from viability.

**Verdict: Not verifiable** (runtime not re-probed; no probe authorized). Source-derived support is sound except for unbounded notice retention (F-01-08).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | full 365-day attempt; `advance_one_day` / sleep up to 30 days (`src/farmbench/runner/phase-controller.ts#parseSleepRequest`) |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; horizon gates in `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`horizonEndAbsoluteDay`, `clampSleepToHorizon`) |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` → `#invokeToolCore` → `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` |
| Engine mutation | `src/farmbench/engine/clock.ts#advancePhase`; per-system mutations in canonical order |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/facade.ts#endPhase` |
| Persisted state | `FarmState` snapshots per phase; `LedgerState.nextPostingSequence`; `WorkOrderState.overdueBumps` (lifetime per order); `HerdState.copperDoseStamps` and other bounded rings |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Recovery action | n/a |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/nav.ts#terminalNavCents` |
| Exact source symbol | `src/farmbench/core/rng.ts#uniform`; `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Evidence class | source-verified for code properties; **no runtime-probed claim** |

## Source-derived repeatability support

- Determinism: every draw is addressed by `(seed, stream, day, phase, index)` with no mutable generator state (`src/farmbench/core/rng.ts#uniform`); streams are isolated per domain (`#RNG_STREAMS`), so a livestock draw cannot perturb weather.
- Cross-year safety: absolute-day ordinals are used by pause age, overdue age, quarantine, waste due dates, deadlines and previous-day reconstruction (`src/farmbench/engine/scheduler/carry-over.ts#pausedDays`, `src/farmbench/engine/waste-system.ts#wasteDayOrdinal`, `src/farmbench/engine/observe-alerts.ts#previousDayResult`).
- Bounded rings: health episodes 64, copper stamps, condition history 14, movements 256, apiary contracts, memory archive 1,000, provider turns 5,000 (`src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS`, `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, `src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION`).
- Sleep is bounded and clamped to the horizon (`src/farmbench/runner/dispatcher.ts#clampSleepToHorizon`; `MAX_END_DAY_TRANSITIONS = PHASES.length + 1` in `src/farmbench/runner/phase-controller.ts`).
- Bankruptcy freezes the clock rather than spinning the end-day cascade (`src/farmbench/runner/dispatcher.ts#invokeToolCore` lines 1485-1497; `src/farmbench/engine/facade.ts#endPhase` returns a bankrupt run unticked).

## Economics caveat

- **F-01-08 (Low):** `state.notices` has no persisted bound. The observation view caps at 100 (`src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES`), but the stored array keeps every notice for the life of the run. A 730-day run therefore carries monotonically growing snapshot and prompt-selection cost. No source path turns that growth into a harness fault, but the bounded-state contract is not met.

## Why not probed

No fixed-seed public-dispatcher probe was authorized for this audit, so a 365/730-day termination is not claimed. Verdicts above are source-derived only.
