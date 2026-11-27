# Stage 1 — Orientation

Before routing a lot the agent needs to see cut-flower lots, their grades, cull counts, compost windrows, waste duties and food-safety blocks. Generic reads exist; flower-specific fields do not.

## What works

- `buildObservation` (`observe.ts:2280`) publishes `sales.saleableLots` with `grade`, `quantity`, `unit`, `traceable`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours` and `enablingTool` (`observe-views.ts:584-664`), plus `storage` lots (`observe.ts:2453`).
- `get_food_safety_status` and `get_waste_status` are registered read tools; `get_waste_status` discloses the collection authority alongside the caller schedule (`lat.md/environmental-systems.md:19-25`).
- Compost windrows are observable through `manureAlerts` (`manure-storage.ts#manureAlerts`, cited at `lat.md/environmental-systems.md:25,43`), which surfaces turn-due and cure state from the persisted records.
- `get_market_standing` (`market-channels.ts:266-285`) publishes standing and direct sales per channel; the food-bank cap and remaining units are in `state.extendedSystems.foodBank` via `foodBankIntakeOf` (`community.ts:240-242`).

## What is broken or missing for an AI agent

- There is **no flower cull count** on any lot: harvest grades are grain/carcass/fresh-market labels (`crop-completion.ts:1991-2005`, `grade-discounts.ts:19-56`), and the keyword sweep finds no flower-grade string in source. An agent cannot distinguish "sound bunch" from "cull stem" in observation.
- No compost feedstock view identifies flower material: `CompostWindrowRecord.feedstockSpeciesId` is always `dominantManureSpecies(state)` (`manure-storage.ts:719,399`).
- `WasteDutyKind` (`waste-system.ts:63-74`) has no flower-cull duty, so `get_waste_status` cannot report one.
- `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) has no cull-flower grade, so a lot graded `florist_cull` would appear sound at the donation and sale outlets.
- `get_market_channels` (`quotes.ts:261-309`) has no crop row for flowers, so no market route is discoverable for sound bunches either.

## How to fix

1. Add `cullCount` (and `soundCount`) to the inventory lot seam written by the cut/harvest path, and publish them in `buildSalesObservationSlices` (`observe-views.ts:634-663`).
2. Add `florist_cull` to `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) and to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) with a prohibitive haircut.
3. Add a `flower_cull` `WasteDutyKind` (`waste-system.ts:63-74`) and a `feedstockSource` field on compost windrows (`manure-storage.ts:685-735`).

## Evidence

- `src/farmbench/engine/observe.ts:2280,2453`; `engine/observe-views.ts:584-664`; `engine/manure-storage.ts:399,685-735`; `engine/waste-system.ts:63-74`; `engine/food-safety.ts:408-416`; `engine/community.ts:240-242`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('get_waste_status', {})` and read `buildObservation().sales.saleableLots`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: no flower cull field in any slice. [[lat.md/crops#Yield and harvest]]
