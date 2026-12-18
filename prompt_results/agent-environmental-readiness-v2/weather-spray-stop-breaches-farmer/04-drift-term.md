# Stage 4 — Drift term

Question: does deposition physically cause violations?

## What works

- **source-verified** `src/farmbench/engine/weather.ts#driftDepositionFactor`
  (`:1650-1682`) computes downwind deposition from source/target geometry, wind speed and
  bearing: zero inside the label buffer or crosswind, `cos²` directional taper, distance decay
  and a wind push term. `#driftSetbackDistanceM` (`:1685-1696`) widens the buffer with wind.
- **source-verified** `src/farmbench/engine/crop-interventions.ts#sprayPassGeometry`
  (`:264-285`) and `#sprayDriftExposureFromGeometry` (`:287-302`) feed
  `applySprayDriftComplaints` (`:344-438`), which rolls exposure per downwind neighbour and
  files a complaint with a standing delta through `recordDriftComplaint`.
- **source-verified** `sprayTicketDriftMultiplier` (`src/farmbench/engine/spray-ticket-terms.ts:167-183`)
  halves complaint odds for a complete ticket with confirmed read-back, keeps three quarters
  for a specified ticket and raises odds for a vague one; settlement passes it into the
  complaint path (`src/farmbench/engine/crop-operations.ts:1224-1245`).
- **source-verified** drift deposition also reduces spray efficacy
  (`src/farmbench/engine/crop-operations.ts:1031-1087`).

## Gaps

- **source-verified** `sprayStopBreach` does not use `driftDepositionFactor`; the stop decision
  is purely wind/rain cutoffs while drift is a separate downstream roll (F5).
- **source-verified** the drift-risk tolerance is split: 0.35 in
  `application-constraints.ts:29` (used by `spray_field` and observation) versus 0.25 in
  `community.ts:1033` (used by `get_drift_risk`), and buffer mitigation is priced only in the
  advisory (N5).
- **source-verified** `#applySprayTicketDriftTerm` has no production caller; only the
  multiplier is used directly (`src/farmbench/engine/spray-ticket-terms.ts:186-213`; N9).
- The complaint outcome is seeded and probabilistic, so an identical breach can produce no
  neighbour complaint.

## Fix

- Feed the computed deposition at the nearest sensitive neighbour into the stop decision so
  the physical model and the rule agree.
- Use one drift tolerance everywhere and pass the ticket buffer into the booking check.
- Wire or delete `applySprayTicketDriftTerm`.

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = none (static audit).
