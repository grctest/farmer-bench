# Stage 4 — Latency

**Question:** does `advanceConsultationNight` deliver a reply only after the promised number of nights elapses?

## What works

- `src/farmbench/engine/consultation.ts#requestConsultation` sets `arrival = addInfoDays({yearIndex: clock.yearIndex, day: clock.day}, SPECIALISTS[id].lagDays)` and persists `arrivalYearIndex`/`arrivalDay` on the record (~478–481, ~515–516). `src/farmbench/engine/info-state.ts#addInfoDays` does the fixed `yearIndex*365 + day - 1 + days` wrap. The advertised lags are vet 2, agronomist 3, nutritionist 2, accountant 5, lawyer 6, union rep 1 days (`SPECIALISTS`).
- `src/farmbench/engine/consultation.ts#advanceConsultationNight` (593–788) is the **only** place that stamps `confidence`/`suggestion`. Its guard at ~606–611 returns the request unchanged when `request.suggestion !== undefined || now < request.arrivalYearIndex*365 + request.arrivalDay`, where `now = clock.yearIndex*365 + clock.day`. A reply cannot appear early, and an already-delivered reply cannot be re-drawn.
- **Live caller chain (source-verified):** `end_phase`/`end_day` → `runner/phase-advance.ts#advanceSessionPhase` → `engine/facade.ts#endPhase` → `engine/tick.ts#runTick` (seed threaded) → `engine/systems.ts#createStandardSystems` → `engine/finance-system.ts#createFinanceSystem.run` (only when `clock.phase === 'night'`) → `advanceConsultationNight(next, ctx.clock, ctx.seed)` at line 184. So every Night of the 365-day run resolves exactly the due replies.
- Delivery is seeded and deterministic: the draw is `uniform(seed, 'consult.reliability', clock.day, 'reply:<id>', 0)` with `src/farmbench/engine/system-seed.ts#systemSeed` defaulting to `context.seed`, which the facade passes as `run.seed`. The same `--seed 1` therefore reproduces identical arrival-day resolution and reply values.
- On resolution the engine posts a `CONSULT_REPLY_READY` notice (749–759), moves reputation for vet/agronomist/nutritionist (765–786) and surfaces the result through `consultationAlerts` (`replyState: 'ready'`). These are observable state mutations, not advisory text.

## What is broken or missing for an AI agent

- **Boundary caveat (not a defect):** `requestConsultation` refuses a booking whose `arrival.yearIndex > clock.yearIndex` with `VALIDATION_ERROR` / `reason: 'reply would fall outside the 365-day run horizon'` (~482–494). In a single 365-day year a lawyer (6-day lag) cannot be booked on days 360–365, nor a union rep (1-day lag) on day 365. The agent sees the reason but must plan consult bookings well before the last week.
- **Finding F6 (LOW):** the reliability draw is keyed to the *delivery* day (`clock.day`), not the request's own coordinate. The record id already encodes the request day, so a reply's value is still deterministic; but the design couples reply quality to when Night happens to resolve it rather than to the booking, which is a fragile determinism seam if Night settlement order ever changes.
- No runtime probe was run, so "delivers only after the promised nights" is established statically from the `now < arrival` guard and the nightly caller chain.

## Evidence

- `src/farmbench/engine/consultation.ts#requestConsultation`, `#advanceConsultationNight`, `#ConsultationRecord.arrivalDay`.
- `src/farmbench/engine/info-state.ts#addInfoDays`; `src/farmbench/engine/system-seed.ts#systemSeed`.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` line 184; `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/facade.ts#endPhase` line 340; `src/farmbench/engine/tick.ts#runTick`.
- `lat.md/information-programs.md#Professional consultations`; `lat.md/information-programs.md#Information dating`; `lat.md/simulation.md`.
