# Stage 4 — Latency

## Question

Does `advanceConsultationNight` deliver a reply only after the promised number of nights elapses?

## Intended contract (docs)

`lat.md/information-programs.md#Professional consultations:53-55` says `requestConsultation` sets a reply day with `info-state.ts#addInfoDays` and `advanceConsultationNight` resolves replies on the isolated `consult.reliability` stream. `lat.md/simulation.md#Phase clock:7-11` says night is non-interactive and `lat.md/simulation.md#Tick ordering:13-17` fixes one canonical system order.

## What works

- `requestConsultation` computes `arrival = addInfoDays({yearIndex, day}, specialist.lagDays)` (`consultation.ts:193-196`); `addInfoDays` (`info-state.ts:167-176`) wraps safely on the 365-day calendar. Seed-1 vet request on day 1 gave `arrivalDay: 3` (vet `lagDays: 2`), agronomist `4` (lag 3), accountant `6` (lag 5), lawyer `7` (lag 6), union rep `2` (lag 1) — each exactly the documented lag.
- The night gate is real: `advanceConsultationNight` (`consultation.ts:258-263`) returns the request unchanged while `now < arrivalYearIndex*365 + arrivalDay`, using `clock.yearIndex*365 + clock.day` as `now`. It is deterministic on the registered `consult.reliability` stream (`core/rng.ts:81`).
- Live caller chain: `finance-system.ts#createFinanceSystem:120` calls `advanceConsultationNight` inside the Night-only pass (`finance-system.ts:85`), and `createFinanceSystem` is in the canonical system set (`systems.ts:135,185`; `tick.ts:32`). So the gate executes every Night of a real run, not just in unit tests.
- Seed-1 latency trace (`probe-consultation-2.ts`, status readback each `end_phase`): `suggestion`/`confidence` were `null` at `0:1:morning`, `0:1:afternoon`, `0:1:evening`, `0:2:*`, `0:3:*` (arrival day 3) and first became non-null at `0:4:afternoon` with `suggestion: 'treat', confidence: 0.722` — i.e. after the night that closes day 3. The engine record resolves at that same night and a `CONSULT_REPLY_READY` notice is emitted (`consultation.ts:299-309`).
- Re-resolution is idempotent (`consultation.ts:259` skips records that already have a suggestion), so a second night does not re-roll the reply.

## What is broken or missing for an AI agent

- The latency guarantee itself holds — no defect. The agent-visible gap is that the reply-ready notice is not surfaced in the observation (Stage 1 / F2): the only consult alert after resolution reads `Consult reply pending from vet`, so the agent cannot tell from the observation that the wait is over and must poll `manage_consultation status`.
- Minor: during the morning reflection window `manage_consultation` is `PHASE_NOT_ALLOWED`, so a status poll there returns no data even on a day when the reply has arrived (Stage 2 / F4).

## Fix

No change to the latency gate. Add a `ready` alert as in Stage 1 so the end of the wait is observable without polling.

## Evidence citations

`src/farmbench/engine/consultation.ts#requestConsultation:193-196`, `#advanceConsultationNight:248-311`, `#CONSULT_REPLY_READY:299-309`; `src/farmbench/engine/info-state.ts#addInfoDays:167-176`; `src/farmbench/core/rng.ts#RNG_STREAMS:81`; `src/farmbench/engine/finance-system.ts:85,120`; `src/farmbench/engine/systems.ts:135,185`; seed-1 probe fields `vetRecordArrival`, `trace`.
