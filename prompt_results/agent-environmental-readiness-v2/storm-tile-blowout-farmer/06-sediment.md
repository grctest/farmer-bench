# Stage 6 — Sediment

Question: are erosion losses settled with real consequences?

## What works

- **source-verified** `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` prices
  sediment from the field drainage, runoff depth and slope; `waterwaySedimentLossForField` is
  the agronomy wrapper.
- **source-verified** `src/farmbench/engine/agronomy.ts:1516-1539` adds the waterway sediment
  to the erosion rate for managed fields, converts the nightly share, and applies a real soil
  debit via `applyErosionSoilDebit` (nutrient/soil loss), so sediment is not a notice.
- **source-verified** the debit is bounded (`lossFraction` capped at 0.002 per night), so one
  storm cannot erase the field.

## Gaps

- The waterway condition reduced by a blowout is an input to sediment loss but is never restored, so the loss persists for the rest of the run after one blowout.
- There is no downstream consequence (ditch contamination/complaint) from the sediment mass on this path; the yard-runoff audit covers the complaint side.
- Sediment is not reported to the agent as a number on any status tool.

## Fix

- Publish the annualized sediment loss on `get_drainage_status`, and route a share into the ditch/waterway contamination path so the off-field consequence exists.
