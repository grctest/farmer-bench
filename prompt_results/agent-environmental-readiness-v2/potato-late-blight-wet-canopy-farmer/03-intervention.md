# Stage 3 — Intervention

Question: does a timely spray or resistant variety change the persisted pressure rather than only a notice?

## What works

- **source-verified** `potatoBlightTimingAdjustment({sprayedProtectant, blightPressure,
  sprayDayOrdinal, pressureWindowStartDay, pressureWindowEndDay})` is called at harvest
  completion (`crop-completion-harvest.ts:1178`): a protectant inside the recorded window keeps
  value factor `1 − pressure × 0.1` (floor 0.9) with grade US No. 1/2; a missed window at
  pressure ≥ 0.55 pays 0.6 and sample grade, ≥ 0.3 pays 0.85 and US No. 2.
- **source-verified** the spray is a real work order with machine, operator and cash cost, and its completion day is the ordinal compared with the persisted window.

## Gaps

- **source-verified** nothing lowers the *persisted pressure*: `potatoBlightPressure` is recomputed from weather/history/stage every Night with no fungicide, resistance or sanitation input, so the same canopy still reads high after a perfect spray. The prompt's "[Medium-High] spray/variety never changes persisted blight pressure" is confirmed.
- There is no resistant-variety trait in the pressure computation (varieties only carry yield/maturity traits), so the "resistant variety" lever does not exist for blight.
- The pressure window must be recorded on the order; if absent, any protectant counts (`inWindow = sprayedProtectant`), which makes a late spray as good as a timely one on legacy state.

## Fix

- `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`: add a persisted fungicide-protection term (days of cover from completed sprays) and a variety resistance factor; pass them from the agronomy call site.
