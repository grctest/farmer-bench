# Findings and fixes — paid consultation (current source)

Severity-ranked. `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

## F1 — MEDIUM: global 24-consult cap with no pruning defeats second-year headroom

`consultationsFor` returns all stored requests across years; `MAX_CONSULTATIONS = 24` counts them all. Six specialists × 6/year already reaches 24 in a single year, so a full first season exhausts the global cap and no consultation can be booked in year 2, despite the per-specialist cap comment promising headroom. [source-verified]

- Evidence: `src/farmbench/engine/consultation.ts:90,92-96,276-281,377-388`; probe `MAX_CONSULTS_PER_SPECIALIST = 6`. [runtime-probed]
- Fix: filter `requests` in `requestConsultation` to the current crop year (or prune replies older than `STALE_ADVICE_DAYS`) before applying `MAX_CONSULTATIONS`, and align the invariant check `assertConsultationState` (`consultation.ts:1229`) to the same scope.
- Verified fixed? No.

## F2 — LOW: late-season bookings are refused by the 365-day horizon check

`requestConsultation` rejects any request whose `arrival = addInfoDays(requestDate, lagDays)` crosses into the next year (`arrival.yearIndex > clock.yearIndex`). For the lawyer (lag 6) that means days 360–365 are unbookable, and no queued reply can arrive in the following season. [source-verified]

- Evidence: `src/farmbench/engine/consultation.ts:404-419`; `SPECIALISTS.lawyer.lagDays = 6` at `:63-70`. [runtime-probed]
- Fix: allow cross-year arrival by recording `arrivalYearIndex` and letting `advanceConsultationNight` compare absolute days (`now >= arrivalYearIndex*365 + arrivalDay`), which the reply gate already does (`:531`); the horizon guard is redundant.
- Verified fixed? No.

## F3 — LOW: global cap is not disclosed in orientation/status

`consultationAlerts` publishes the per-specialist `max` (`consultation.ts:1229`) but the status surface does not expose remaining global capacity, so an agent cannot see that year-2 bookings will be blocked until the request fails with `RECORD_CAP_EXCEEDED`. [source-verified]

- Evidence: `consultation.ts:1220-1235` (alerts data) vs `:377-379` (global cap branch). [source-verified]
- Fix: publish `{globalUsed, globalMax, perSpecialistUsed, perSpecialistMax}` in `get_consultation_status`/alerts so the cap is observable before the failed call.
- Verified fixed? No.

## Now-fixed items (previous suspected seams resolved against current source)

- **Fee is real:** `requestConsultation` posts `professional_fees`/`cash` ledger entries and recomputes cash (`consultation.ts:441-458`); vet fee is state-derived via reputation (`:390-400`). [source-verified]
- **Latency is real:** arrival stamped with `addInfoDays`, night gate `now < arrival` (`consultation.ts:404-434,528-535`), live Night caller `finance-system.ts:145`. [source-verified]
- **Scope is enforced:** `SPECIALIST_TOPICS` rejection branch (`consultation.ts:311-326`); probe vet = health. [runtime-probed]
- **Confidence is bounded/noisy and conflict-scoped:** `(skill - bias + draw noise) * terms`, clamp 0.3..1, `conflictNoted` (`consultation.ts:544-554,595`). [source-verified]
- **Suggestions are closed-vocabulary:** `CONSULT_SUGGESTIONS`/`CONFIDENT_CONSULT_SUGGESTIONS` typed subset (`consultation.ts:164-185,558-589`); probe matched. [runtime-probed]
- **Per-specialist spam is blocked:** `MAX_CONSULTS_PER_SPECIALIST = 6` per year (`consultation.ts:380-388`). [source-verified]
