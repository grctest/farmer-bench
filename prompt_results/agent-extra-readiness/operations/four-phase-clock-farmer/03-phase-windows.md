# Stage 3 — Phase windows

## Question

Are `PHASE_WINDOWS` boundaries enforced so a phase begins and ends at the documented tick, and does the agent see those windows?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` says "four phases per day drive interaction budgets and the nightly settlement close," that `PHASE_WINDOWS` defines morning/afternoon/evening as interactive with per-phase round limits and night as non-interactive with zero rounds, and that the dispatcher enforces this at the tool boundary. `lat.md/core-primitives.md#Calendar` and `lat.md/glossary.md#Simulation terms` give the 4-ticks-per-day cadence.

## What works

- The windows are a complete, closed table: `src/farmbench/engine/clock.ts#PHASE_WINDOWS:20-49` declares all four phases with hours `6–12`, `12–17`, `17–21`, `21–6`, `maxRounds` `5/4/4/0`, and night `interactive:false`. Probe echoed the full table and `night_is_noninteractive: true`.
- `maxRounds` is enforced live. `src/farmbench/runner/dispatcher.ts#maxRoundsForPhase:137-141` reads `PHASE_WINDOWS[phase].maxRounds`; the `--seed 1` probe performed 4 consecutive read-only calls while in `evening` and the 4th envelope carried `phaseClosed: {reason:'round_budget_exhausted', phase:'evening', nextPhase:'reflection'}`. `src/farmbench/providers/session.ts:323` and `src/farmbench/providers/prompt.ts:212` use the same table for provider round budgets, so prompt and dispatcher agree.
- Night gating is live: `dispatcher.ts#invokeToolCore:1001-1022` rejects non-read mutations with `PHASE_NOT_ALLOWED` when `!isInteractivePhase(clockPhase)` (from `clock.ts#isInteractivePhase:139-141`).
- The window *hours* are consumed, not dead: `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:110-117` derives `windowHours`/`fieldHours` from `startHour`/`endHour` and daylight overlap; `src/farmbench/engine/market-system.ts#createMarketSystem:161-163` derives wet-holding `elapsedHours` from the same pair.

## What is broken or missing for an AI agent

- **The hour bounds do not define tick boundaries.** The live callers above use `startHour`/`endHour` only as a duration `(endHour - startHour + 24) % 24` for capacity and spoilage clocks. The actual phase boundary is decided solely by `src/farmbench/engine/clock.ts#advancePhase:100-131`, which walks `PHASES` (`clock.ts:4`) and increments `ticks` by one — no window field participates. Probe short trace: ticks `0,1,2,4,5,6,8,…`, i.e. four phase-ends per day driven by `PHASES.length`, not by `6/12/17/21` o'clock. A reader of `lat.md/simulation.md#Phase clock` who expects the windows to place phases at those hours will draw the wrong conclusion.
- **No boundary is observable to the agent.** `buildObservation` exposes only the *current* phase (`observe.ts:1968`). There is no `windowStartTick`, `windowEndTick`, `ticksRemainingInPhase`, or published `PHASE_WINDOWS` view, so an agent cannot reconcile "evening is 17:00–21:00, 4 rounds" against "tick 2 of 4" without source access.
- **The night gate is unreachable in normal play.** Because the evening tool call cascades through night into morning ([Stage 5](05-phase-commit.md)), the agent never occupies `phase:'night'`, so the `PHASE_NOT_ALLOWED` branch at `dispatcher.ts:1004-1021` never fires from a normal `end_phase` loop. It is live code with no reachable caller in the single-agent clock loop.

## Fix

1. State explicitly in `lat.md/simulation.md#Phase clock` that tick boundaries derive from `PHASES`/`PHASES_PER_DAY` (4 per day) while `startHour`/`endHour` are duration inputs to capacity and wet-holding; add an invariant that `PHASES.length === Object.keys(PHASE_WINDOWS).length` and that the four hour windows partition 24 hours.
2. Publish a `clock` view in `buildObservation` with `phaseWindow` (`startHour`, `endHour`, `interactive`, `maxRounds`) and `ticksRemainingInPhase = 1 - (clock.ticks % PHASES_PER_DAY)` so the agent can reconcile the documented window against the observed tick.
3. If night should be a real interaction boundary, stop auto-cascading evening→night→morning inside one `end_phase` call, or expose a read-only night snapshot so the dispatcher gate is reachable/observable.

## Evidence citations

`--seed 1` probe fields `constants.phaseWindows`, `constants.night_is_noninteractive`, `round_budget`, `short_trace.phase_sequence`, `short_trace.tick_increments`. Source files: `src/farmbench/engine/clock.ts#PHASE_WINDOWS:20-49`, `#advancePhase:100-131`, `#isInteractivePhase:139-141`; `src/farmbench/runner/dispatcher.ts#maxRoundsForPhase:137-141`, `#invokeToolCore:1001-1022`; `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:110-117`; `src/farmbench/engine/market-system.ts#createMarketSystem:161-163`. Docs: `lat.md/simulation.md#Phase clock`.
