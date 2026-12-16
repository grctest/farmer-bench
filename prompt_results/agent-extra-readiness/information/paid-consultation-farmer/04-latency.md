# Stage 4 — Latency

Question: does `advanceConsultationNight` deliver a reply only after the promised number of nights elapses?

## What works

- `src/farmbench/engine/consultation.ts#advanceConsultationNight` skips any request that already has a `suggestion` or whose `now < arrivalYearIndex*365 + arrivalDay`, and only then computes confidence/suggestion (source-verified, lines ~593–710).
- `requestConsultation` stamps `arrival = clock + SPECIALISTS[id].lagDays` via `info-state.ts#addInfoDays`, so the promised lag is the catalog lag (1–6 days), persisted in state.
- The Night caller is `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line ~184 `advanceConsultationNight(next, ctx.clock, ctx.seed)`), so delivery happens on the Night pass, not on the request tick.

## What is broken or missing

- The draw is keyed by the delivery day (`uniform(seed, 'consult.reliability', clock.day, 'reply:<id>', 0)`); because `clock.day` is the delivery day rather than the request day, a reply's noise depends on when the Night lands, which is deterministic but makes the promised lag part of the draw identity. Not a defect, but worth noting for replay reasoning.

## Evidence

- Source-verified: `consultation.ts` lines 478–498, 593–710; `finance-system.ts` line 184.
