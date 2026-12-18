# Stage 1 — Orientation

**Agent question:** before I advance time, can I observe the current tick, phase and crop-year
progress, and discover the tools that let me act?

## Documented contract (committed-artifact)

- `lat.md/core-primitives.md#Calendar`: a crop year is 365 days × 4 phases; `absoluteRunDay` is the
  single zero-based coordinate; `calendarDateFromRunDay` is the March–February date authority.
- `lat.md/simulation.md#Phase clock`: `Phase` threads through the dispatcher, observation builder
  and provider loop so phase-gated tools and prompts stay consistent.
- `lat.md/tools.md#Observations`: `buildObservation` projects farm truth into one `Observation`,
  and `get_observation` is the phase-`'*'` read that rebuilds it per round.
- `lat.md/architecture.md#Module layers`: `observe` is on the read side of the engine boundary — a
  state transition cannot import it.

## Source evidence (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` (lines 4331–4337) returns at the top level:
  `yearIndex: clock.yearIndex`, `day: clock.day`, `phase: clock.phase`, `tick: clock.ticks`,
  `date: resolveDate(clock.yearIndex, clock.day, clock.phase)`. This is the observation the agent
  reads before any advance.
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`: `get_observation` is `order: 0`,
  `phase: '*'`, and its handler (line 338) calls `buildObservation(state, {...})`. It is therefore
  callable in every phase, including night and reflection.
- `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` (lines 1644–1649): for `get_observation`
  with code `OK`, `withObservationRounds` injects `sessionOperatorTelemetry` (phase, rounds used /
  left, work-order diagnostics, phase locks, seed, spatial checksum) into the observation.
- `src/farmbench/runner/dispatcher.ts#envelope` (lines 723–749): every tool envelope carries
  `availableTools` (the phase-filtered callable tool names), `roundsUsed`, `roundsLeft`,
  `phaseClosing`, `stateHash`, `navCents`, and a `ROUND_BUDGET_LOW` advisory at one round left.
- `src/farmbench/engine/observe.ts` (lines 4340–4349): each opportunity carries `tool`, `label`,
  `requires` and `enablingTool`, validated by `validateRegisteredToolReference`, so an agent sees
  the enabling tool for a lever before acting on it (see `lat.md/tools.md#Tool contracts and perception`).
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and `#toolArgSchema` derive the
  provider-visible argument surface from handler keys, filtered by `REJECTED_PRICE_ARG_KEYS`; the
  dispatcher re-checks it with `tool-validation.ts#validateToolArgs`. `get_observation` therefore
  advertises the arguments its handler actually reads.

## What works

- The agent can ground itself on the exact clock coordinate (`yearIndex`, `day`, `phase`, `tick`)
  and a resolved calendar `date` through one read-only tool available in all phases.
- Round budget, callable tools and enabling-tool hints travel with the observation/envelope, so the
  agent can plan a phase before spending rounds. Two `--seed 1` runs would see the same opening
  coordinate (static contract; runtime not re-probed).

## What is broken or missing for an AI agent

- **No explicit crop-year progress field (F5).** The observation publishes the raw `tick` but not a
  derived `ticksIntoYear = tick - yearIndex * TICKS_PER_CROP_YEAR` or `ticksRemainingInYear`. An
  agent must derive 1460-boundary progress itself. This is an observability gap, not a clock defect.
  Fix: add both derived fields to `buildObservation`, sourced from `calendar.ts#TICKS_PER_CROP_YEAR`.

## Verdict

**WORKING**, with one optional observability improvement (F5). No clock-related blocker at
orientation. No runtime probe was run.
