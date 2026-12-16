# Stage 4 — Drift term

Question: does deposition physically cause violations?

## What works

- **source-verified** `driftDepositionFactor` (`src/farmbench/engine/weather.ts:1650`) computes downwind deposition from source/target geometry, wind speed and bearing, with zero inside the label buffer or crosswind, distance decay and a wind push term.
- **source-verified** `applySprayDriftComplaints` (`crop-interventions.ts`) uses the drift factor to decide whether a downwind, exposed neighbour is charged, and `recordDriftComplaint` applies the standing delta.
- **source-verified** `sprayTicketDriftMultiplier` reduces the complaint probability for a precise ticket and raises it for a vague one (`applySprayTicketDriftTerm`), so the drift term is a real probability multiplier.

## Gaps

- The drift complaint is seeded and probabilistic; a breach can produce no complaint at a distant neighbour, so the penalty is not deterministic.
- `sprayStopBreach` itself does not use `driftDepositionFactor`; the stop decision is purely wind/rain cutoffs, while drift is a separate downstream roll.

## Fix

- Feed the computed deposition into the stop decision (e.g. breach when deposition at the nearest neighbour exceeds the tolerance) so the physical model and the rule agree.
