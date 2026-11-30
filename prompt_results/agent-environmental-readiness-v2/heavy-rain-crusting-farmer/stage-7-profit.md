# Stage 7 — Profit

A fixed-seed 365-day year must reward avoiding or replanting crusting rather than treating emergence loss as cosmetic.

## What works
The published counterfactual for this lens exists: `docs/reference/scripted-year-baseline.json:413-420` records seed 3, NAV delta 54,392 cents, `pass: true` — distinct from the generic soil-proxy lenses. `lat.md/crops.md#Planting timing and weather losses` documents that replant triggers turn a crust loss into a second-pass decision. No live model provider was used.

## What is broken or missing for an agent
The counterfactual is defined as `fieldLens('heavy-rain-crusting-farmer', 'field.compaction + soil N', {compaction:0,...FERTILE}, {compaction:0.9,...DEPLETED}, ['replanted','crusted'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:691-697`) — a compaction/soil-fertility contrast, not a crust-rain versus no-crust-rain contrast. All three published reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`), so there is no profitable-year demonstration.

## Fix
Add a driver arm that holds soil constant and varies only crusting rain plus replant response; publish a profitable seed with recomputed NAV.

## Evidence
[A] committed-artifact read; [S] source-verified driver definition. No source, config or artifact was modified.

## Renewal (current source)

Stage is only partially functional: the published lens at `lifecycle-drivers-environmental.ts:692-697` is a `fieldLens` over compaction/soil N rather than crust rain, so no profit signal is attributable to crusting. This is finding F1; no profitable reference seed is published.
