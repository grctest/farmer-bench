# Stage: clock and tick

Design intent from `lat.md/simulation.md` (Phase clock, Tick ordering, Sleep and
multi-day advance), `lat.md/tools.md` (Dispatcher sessions) and
`lat.md/runner-internals.md` (Phase control and reflection).

## The no-op loop

`src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (35-111):

- validates `years` as a positive safe integer and requests `years * 1460`
  phase steps (40-48);
- creates one run and one `ToolSession` (49-81);
- loops until the requested ticks elapse, breaking first when
  `bankruptcyReason(state) !== null` (88-98);
- each iteration invokes `end_day` if `session.reflectionPhase`, otherwise
  `end_phase`, and throws if the call fails (92-97);
- returns `{seed, steps, finalHash, navCents}` where `steps` is the *actual*
  ticks advanced (99-110).

The no-op never calls `reflect` or a sleep (`wake_in_days`), and it performs no
farm mutation. `runDispatcherNoopYear` is the one-year wrapper (113-118).

## Phase clock

`lat.md/simulation.md` (Phase clock) and `lat.md/core-primitives.md` (Calendar):
365 days x 4 phases = 1,460 ticks; morning/afternoon/evening are interactive
with round budgets 5/4/4, night is non-interactive with zero rounds;
`advancePhase` rolls day 365 into the next year index. The clock tools
(`src/farmbench/tools/registry/clock.ts`): `end_phase` (78) validates
`reflect`, `wake_in_days` (1-30) and `interrupt` (`critical|none`), previews
wake alerts from public state and returns the current phase/day; `end_day` (79)
and `reflect` (80, phase `R`) are thin entries - the dispatcher owns the actual
transition (`clock.ts:11-136`; `src/farmbench/runner/dispatcher.ts:1400-1429`).
Because the handler returns state unchanged, a no-op cannot mutate anything by
advancing.

`end_day` cascades to the next morning through `advanceSessionPhase`, bounded by
`MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5`, and stops mid-cascade if
bankruptcy freezes the clock (`dispatcher.ts:1406-1419`; `simulation.md` Sleep
and multi-day advance). In the pure no-op, reflection is never requested or
eligible, so the `end_day` branch is effectively unexercised (finding N-10-04).

## Tick order and invariants

`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (33-50) fixes sixteen
slots: clock, climate, events, scheduler, agronomy, livestock, apiary,
aquaculture, machinery, labor, markets, supplyShocks, competitors, finance,
scoring, observation. `#runTick` (87-120):

1. asserts the expected set when supplied (`#assertSameSystemSet`, 127-141);
2. validates order, rejecting unknown, duplicate or out-of-order systems
   (`#validateSystemOrder`, 144-163);
3. advances the clock first and passes the pre-advance clock as
   `completedClock` (98-105), so systems price the phase that just closed;
4. runs each system in order;
5. optionally checks summary invariants, then `assertStateInvariants`
   (109-119).

`src/farmbench/engine/systems.ts#standardSystemNames` (142-160) and
`#createStandardSystems` (163-229) keep the conditionals in lockstep; the
`scoring` and `observation` slots are reporting passes with no tick factory.
`src/farmbench/engine/facade.ts#endPhase` (301-351) assembles the set from the
catalog, asserts no catalog references, validates on Night close (or
`validateAlways`), refuses to advance when bankrupt (340-342) and detaches
catalog references after the tick (343-349).

No drift or skipped tick follows from this design: the no-op loop calls one
clock tool per iteration and the tick is the only place the clock moves. The
loop's `steps` count is the measured delta, not the requested number, so a
bankruptcy break is visible in the returned value - though not explained (see
N-10-01).
