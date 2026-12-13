# Findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical or High findings.

## PC-01 - Medium - Per-specialist usage counters are lifetime, but the cap is per year

- **Evidence class:** source-verified.
- **Where:** the cap counts requests whose `requestedYearIndex` equals the clock year: `src/farmbench/engine/consultation.ts#requestConsultation` (391-399). The readouts count all retained requests: `src/farmbench/tools/registry/consultation.ts` status `perSpecialistUsed` (242-250) and `src/farmbench/engine/consultation.ts#consultationAlerts` `perSpecialist` (1334-1338).
- **Why:** after a year rollover the agent sees 6/6 used for a specialist while the engine would accept 6 more; before rollover a specialist used 5 last year shows 5/6 even though this year's cap is untouched. The alert and the enforcement disagree, so the agent mis-plans its consultation budget.
- **Exact fix:** compute `perSpecialist` for the current `state.clock.yearIndex` only (and publish a lifetime total as a separate field), in both the status handler and `consultationAlerts`.
- **Positive regression scenario:** in year 2, a specialist with 6 requests in year 1 reads 0/6 and the engine accepts a new request.
- **Negative regression scenario:** the seventh same-year request is still refused with `RECORD_CAP_EXCEEDED`.

## PC-02 - Medium - The reliability draw is recomputable from the published run seed

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight` (548-554) draws `uniform(seed, 'consult.reliability', clock.day, 'reply:${request.id}', 0)`; the seed is published via `src/farmbench/engine/run-config.ts:401-405` and `get_run_config` (`src/farmbench/tools/registry/foundation.ts:1210-1211`); `uniform` is a stateless hash (`src/farmbench/core/rng.ts:96-120`). The request id, arrival day and specialist are all returned to the agent at booking.
- **Why:** an agent that knows the RNG addressing can compute `draw`, hence `confidence` and (except for the accountant override) the `suggestion` before the reply arrives; the "paid opinion" is then fully predictable. It does not break fee/latency/scope/cap, but it empties the confidence signal.
- **Exact fix:** draw on a run-private salted stream, or stop publishing the seed; the same fix as the advice audit's AD-01.
- **Positive regression scenario:** with the public config the draw cannot be reproduced, while replay of persisted state stays bit-identical.
- **Negative regression scenario:** resolution timing, notice, and confidence bounds are unchanged.

## PC-03 - Low - Consultation ids can collide after a cancellation

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/consultation.ts:437` builds `CONSULT-${yearIndex}-${day}-${requests.length}`; `cancelConsultation` removes a record from the array (1412-1470, filter at 1466).
- **Why:** on the same day, booking A (length n), cancelling a different record (length n again) and booking B yields the same id for B as A. Id-based lookups (`consultationAdviceFresh`, `cancelConsultation`, `resolveSecondOpinion`) then alias the wrong record, and notices collide.
- **Exact fix:** use a monotonic sequence persisted in the consultation seam (or include a hash of the brief), never the mutable array length.
- **Positive regression scenario:** two same-day bookings after a cancel have distinct ids.
- **Negative regression scenario:** existing snapshots keep loading (legacy ids remain valid strings).

## PC-04 - Low - The 24-record total cap is never pruned, closing the consultation market in a multi-year run

- **Evidence class:** source-verified.
- **Where:** `MAX_CONSULTATIONS` = 24 (consultation.ts:95) checked at 388-390; resolved records stay in `extendedSystems.consultations.requests` forever (no filter except `cancelConsultation`, 1466, which only works on unreplied requests, 1426-1430, and forfeits most fees, 1430-1445).
- **Why:** a 365-day run treats 24 as a budget, but a multi-year run permanently exhausts it with no retirement of stale replies. An agent that used all six specialists would be locked out later.
- **Exact fix:** prune or archive resolved-and-expired requests before the cap check (keeping a bounded history), or make the cap per-year like the specialist cap.
- **Positive regression scenario:** after replies expire, a new request is accepted in the next year.
- **Negative regression scenario:** the current-year budget still refuses the 25th live request.

## PC-05 - Low - The vet's effective fee can differ from the published menu price

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/consultation.ts#requestConsultation` (402-411) multiplies the vet fee by standing; the menu lists `SPECIALISTS.vet.costCents = 25_000` and only exposes `vetStanding` (registry consultation.ts:214-217, 251-253).
- **Why:** the agent cannot compute the price it will be charged from the status response, so a cash check against 25,000 can be wrong.
- **Exact fix:** publish the effective fee (base x multiplier) for each specialist in status, from the same function the booking uses.
- **Positive regression scenario:** status quotes the exact amount the booking debits.
- **Negative regression scenario:** the base catalog fee remains the multiplier-1 case.

## Notes (not findings)

- Expired replies other than union-rep labour are silently dropped from the advice alert list (`consultationAlerts` filters by `consultationIsFresh`); only the union rep gets an explicit `CONSULT_REPLY_EXPIRED` alert (1370-1398). A generic expired alert would be nicer but is not a broken guarantee.
- `resolveSecondOpinion` is free and reuses paid replies; it cannot create a new consultation, so it is not a cap bypass.
- The 365-day evidence run was not performed: **not re-probed**.
