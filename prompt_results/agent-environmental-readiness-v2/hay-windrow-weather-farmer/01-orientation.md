# Stage 1 — Orientation

Question: do status tools expose seeded cuts, windrow moisture, storage lots and capacity, and the feed budget before a cut is chosen?

## What works

- **source-verified** `src/farmbench/engine/forage.ts#forageAlerts(state)` returns windrow moisture/combustion alerts, and the forage status read (registered in the forage tool group) reports active windrows with moisture band verdicts and bale-window estimates (`ForageWindrowView` around line 608), storage lots and capacity from `FORAGE_STORAGE_CAPACITY_KG`, and the feed budget.
- **source-verified** `FORAGE_STORAGE` (`forage-constants.ts:7`) publishes the per-kind storage profile, and `FORAGE_CROPS` (`forage.ts:73`) publishes crop-specific moisture bands drawn from the catalog.
- **source-verified** alerts fire before a burn because `forageAlerts` reads the same persisted moisture/combustion fields the Night pass writes.

## Gaps

- The readout is one tool group; the storage capacity and the standing field forage are not joined into a single "can I cut now" card.
- Forecast skill for the cut window is not shown beside the bale-window estimate.

## Fix

- Add a `cutWindow` block joining the 7-day forecast, projected windrow moisture and remaining storage capacity to the forage status entry.
