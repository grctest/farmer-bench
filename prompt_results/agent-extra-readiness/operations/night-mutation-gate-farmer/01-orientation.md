# Stage 1 — Orientation

## Question

Does the agent see that the current phase is Night before choosing an action?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` (lines 7–11) defines morning/afternoon/evening as interactive and Night as non-interactive with zero rounds, and says the `Phase` type threads through the dispatcher, observation builder and provider loop so phase-gated tools and prompts stay consistent. `lat.md/providers.md#Session loop` records that the prompt states Night is non-interactive with evening pre-commitment. `lat.md/tools.md#Observations` says `buildObservation` projects a compact truthful view of the current world each round.

## What works

- In a forced/resumed Night session the observation is live and explicitly phase-labelled: `get_observation` returned `ok:true`, `code:'OK'`, `data.phase:'night'`, `data.day:1`, `data.yearIndex:0`, `data.tick:3` across 35 keys (`activity`, `alerts`, `cashFlow`, `deadlines`, `notices`, `opportunities`, `workOrders`, `readiness`, …). So an agent *placed* at Night can orient.
- The phase label comes from `src/farmbench/engine/observe.ts#buildObservation:895` and is a real field, not a notice; `src/farmbench/runner/dispatcher.ts#observationWithSessionContext` is live via `invokeToolInternal:852`.
- `PHASE_WINDOWS.night` (`src/farmbench/engine/clock.ts#PHASE_WINDOWS:20-49`) is `interactive:false, maxRounds:0`; `isInteractivePhase:139` is the single predicate the gate uses.

## What is broken or missing for an AI agent

- **The canonical season never presents a Night phase to choose from.** A 9-call trace on `--seed 1` showed `evening:t2 → morning:d2:t4` on a single `end_phase` (two ticks in one call); `phasesSeen = [morning, afternoon, evening, morning, …]` and `everAtNight:false`. Across a full 365-day dispatcher year (1460 ticks, 1459 calls, 0 blocked) the phases observed before an advance were morning 365, afternoon 365, evening 365, reflection 364, **night 0**. The Night tick runs inside the evening cascade (`src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:209-251`), so there is no decision point at which the agent "sees Night before choosing an action".
- **The observation has `phase`/`day`/`tick`, not a `clock` object** (`dataClock:null`, `clockInData:false`). An agent that expects a nested clock must read several flat fields; the docs do not pin the shape.
- **The tool surface at Night advertises unusable actions** (see [07-batch-probe.md](07-batch-probe.md) and stage 3): 178 tools are advertised, 36 of them mutators, so a forced-Night agent is invited to act and then refused.

## Fix

1. If Night is meant to be an observable decision point, stop the cascade in `advanceInteractivePhase` (`src/farmbench/runner/phase-advance.ts:225-235`) at `night`, advertise a zero-round Night menu, and require a second `end_phase` to reach morning. Then the observation's `phase:'night'` becomes actionable rather than hypothetical.
2. If Night is intentionally a settlement-only tick, correct `lat.md/simulation.md#Phase clock` and `lat.md/providers.md#Session loop` to say the agent never orchestrates a Night turn; the gate is a defensive invariant for forced/resumed sessions only.
3. Add a stable `clock` view (`{yearIndex, day, phase, ticks}`) to `buildObservation` so orientation does not depend on four unrelated flat keys.

## Evidence citations

`src/farmbench/engine/clock.ts#isInteractivePhase:139`, `#PHASE_WINDOWS:20-49`; `src/farmbench/engine/observe.ts#buildObservation:895`; `src/farmbench/runner/dispatcher.ts#invokeToolInternal:852`; `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:209-251`; probes `probe.out` (`normalFlow`, `orientation`) and `probe-365-phase-observability.out`.

---

## Cross-reference

The "resumed or forced night session" in `lat.md/simulation.md#Phase clock` is exactly how the remaining stages reach Night: three direct `endPhase` calls on a `--seed 1` run (`morning:d1:t0 → afternoon:t1 → evening:t2 → night:t3`), then `createSession`. All Night results in stages 2–7 come from such a session.
