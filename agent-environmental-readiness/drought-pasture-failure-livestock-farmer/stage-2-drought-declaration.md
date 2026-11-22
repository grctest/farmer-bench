# Stage 2 — Drought declaration

The agent's whole strategy hinges on a declared drought being detectable, wired into the herd system and active long enough to act. This stage traces the event from catalog to tick context.

## What works

- **The drought event is a real catalog record.** `src/farmbench/catalog/data/events/events.json` defines `id: 'drought'`, `name: 'Drought'`, `trigger: 'weather'`, `annual_probability: 0.12`, `duration_ticks: 28`, `severity: 'high'`, `affected_systems: ['agronomy','livestock']`. [[lat.md/events-markets#Events]]
- **Events are rolled and staged.** `createEventSystem` draws each catalog event on an isolated `events` stream per tick, converts annual probability to a per-tick hazard `1-(1-p)^(1/1460)`, and on a hit writes an `EventState` with `startTick: clock.ticks` and `expiresAtTick: clock.ticks + duration_ticks` into `state.events`, plus an `EVENT_DROUGHT` notice (`src/farmbench/engine/events.ts:84-142,227-236`).
- **`isEventActive` gate is correct.** `isEventActive(events, 'drought', tick)` checks `eventId` plus the half-open `[startTick, expiresAtTick)` window (`events.ts:30-41`).
- **The event system is registered in the canonical tick set.** `createStandardSystems` pushes `createEventSystem(options.events)` (`src/farmbench/engine/systems.ts:17,146`), immediately after climate and before agronomy/livestock (`systems.ts:144-165`). [[lat.md/simulation#Tick ordering]]
- **The flag is genuinely wired into the herd system.** `createLivestockSystem` calls `isEventActive(state.events, 'drought', context.completedClock.ticks)` at `src/farmbench/engine/livestock.ts:306-310` and passes it into `LivestockHerdTickContext` as `drought` at `livestock.ts:450`. `advanceHerdForTick` destructures it at `src/farmbench/engine/livestock-tick.ts:288`. This is not a no-op or notice-only path.
- **Drought is also a valid aid trigger.** `FORAGE_DISASTER_EVENTS` includes `'drought'` at `src/farmbench/engine/disaster-aid.ts:12-19`, so a declared drought can support a feed/grazing aid claim (stage 6).

## What is broken or missing for an agent

- **Declared drought is rare and short.** At 12% annual probability it is absent from ~88% of seasons; when it fires it lasts only 28 ticks = **7 crop-year days**. The 30-day notice clock and 45-day payment lag of disaster aid are much longer than the event itself, so the agent has a narrow window to notice and claim.
- **No drought-specific driver, persona or scenario exists.** `src/farmbench/runner/lifecycle-drivers.ts` and `src/farmbench/runner/personas.ts` contain zero drought mentions; `scenario-library.ts` mentions drought only incidentally. There is no fixed-seed year whose declared-drought response is published as a scored band, so the persona cannot be run as a benchmarkable strategy. [[lat.md/runner-scripts#Lifecycle drivers]]
- **Drought declaration is indistinguishable from climate drought to the agent.** The weather module also has a `drought` *climate regime* (`src/farmbench/engine/weather.ts:344,422,465,618`) that dries the weather stream over months; the event flag is a separate, short, catalog-driven signal. Only the event flag drives livestock water demand and aid eligibility. The two are not reconciled in observation.

## Fix

Add a seeded `drought_response` lifecycle driver and scenario that force or reliably stage a drought event (or publish a band over seeds that actually roll one), with a livestock opening state. Surface both the event flag and the climate regime distinctly in `buildObservation`. Consider lengthening `duration_ticks` or adding a staged "declared" lead-in so the 30-day notice/45-day lag workflow is exercisable within one 365-day run.

See [findings-and-fixes.md](findings-and-fixes.md) F-08, F-10.
