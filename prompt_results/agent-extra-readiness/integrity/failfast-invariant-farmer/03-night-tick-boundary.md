# Stage 3 - Night tick boundary

Does the multi-phase Night settlement drive a hub check after its batched mutations?

## What works

- `endPhase` (`src/farmbench/engine/facade.ts:301-351`) resolves the standard system set, optionally checks the pre-tick state, then calls `runTick` and checks again inside it:

  ```ts
  // facade.ts:333-335
  const validate = options.validate ??
    (run.validateAlways === true || run.state.clock.phase === 'night');
  ```

  `runTick` (`src/farmbench/engine/tick.ts:87-120`) advances the clock, runs the canonical system order, and runs `assertStateInvariants(current)` unless `options.validate` is false (`tick.ts:116-118`).
- The Night-close tick therefore validates the state after every subsystem has run for that day, which is the documented cadence (`lat.md/engine-support.md`; facade comment `:291-300`). The comment states the reason explicitly: the invariant scan is O(state) and Night close already covers every subsystem once per day.
- The four-phase clock is real: `advancePhase` in `tick.ts:104` and `PHASES` from `engine/clock.ts`; the tick system order is enforced (`validateSystemOrder`, `tick.ts:144-163`) and the expected set is asserted exactly (`assertSameSystemSet`, `tick.ts:127-141`).

## What is missing / residual risk

- `F-06`: dawn, morning and afternoon ticks mutate state without any full-hub check. `options.validate` is a public knob (`RunTickOptions`, `tick.ts:72-76`), and `scripts/bench/tick-bench.ts:266` calls `endPhase(..., { validate: false })` for every phase. A corrupt state produced by a day system survives until Night close (or until the next tool call, which does validate). The cheap tier that was designed for this - `assertSummaryInvariants` - is env-gated (`tick.ts:17-18,109-115`) and off by default.
- `endPhase` returns early when `isBankrupt(run.state)` (`facade.ts:340-342`), so a bankrupt run stops ticking entirely; that is terminal-freeze behavior audited by a separate prompt, noted here only because it means no Night check runs after the terminal transition.

## Exact fix

Run `assertSummaryInvariants` unconditionally on every tick (it is O(1)-ish: cash/ledger equality, safe-integer counters, schema version) and keep the full hub on Night close plus `validateAlways`. If a caller passes `validate: false`, require that it also pass the summary tier - or restrict the option to `scripts/bench` via an internal type.

## Verdict

Functional for the Night boundary; residual risk for day-phase mutation windows.
