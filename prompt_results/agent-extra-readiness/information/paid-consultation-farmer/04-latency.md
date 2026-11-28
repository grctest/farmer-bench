# Stage 4 — Latency

Replies arrive only after the promised number of nights. **Works.** [source-verified]

- `requestConsultation` sets `arrival = addInfoDays(requestDate, specialist.lagDays)` and stores `arrivalYearIndex/arrivalDay` on the record (`src/farmbench/engine/consultation.ts:404-407,431-434`).
- `advanceConsultationNight` returns the request unchanged while `now < arrivalYearIndex*365 + arrivalDay`, so no reply is resolved early (`:528-535`); resolution runs on the isolated `consult.reliability` stream (`:537-543`). Live Night caller at `finance-system.ts:145`.
- Probe: `SPECIALISTS` lags 1–6 days; `accountant = 5`. [runtime-probed]

Verdict: latency is enforced by state, not by a displayed promise.
