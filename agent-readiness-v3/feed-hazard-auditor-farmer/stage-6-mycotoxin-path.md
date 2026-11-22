# Stage 6 — Mycotoxin path

## Intended behavior

`lat.md/crop-operations#Hauling and storage` cites `mycotoxinRiskIndex` for warm wet storage and `siloHeatingRisk` / `advanceWetHoldingClocks` / `failedStorageSpoilageFactor` for wet holding. `lat.md/crops#Forage enterprise` and `lat.md/livestock-systems#Nutrition and growth` imply that storage spoilage and mycotoxin can reach feed quality. The auditor expects warm-wet storage warnings **before** a suspect lot is fed.

## What works now

- The engine helpers are correct in isolation. Probe:
  - `mycotoxinRiskIndex(22,25,300)` → `72`; `mycotoxinRiskIndex(14,25,300)` → `0` (dry grain safe). Implementation at `src/farmbench/engine/drying.ts:408-428` uses `wetness × warmth × storageHours × 0.002`, capped at 100.
  - `siloHeatingRisk(22,25,48)` → `true`; `siloHeatingRiskLots([{id:L1,moisturePct:22,wetHoldingHours:48}],25)` → `['L1']` (`src/farmbench/engine/storage-logistics.ts:306-351`).
  - `advanceWetHoldingClocks` advances `wetHoldingHours` and reports `limitsReached` (`:128-178`).
  - `failedStorageSpoilageFactor` adds up to 2x nightly grain shrink for failed bins/silos (`src/farmbench/engine/infrastructure-assets.ts:283-289`), and `market-system.ts:219,252` uses it and `siloHeatingRisk` to price stored-lot shrink and raise `SILO_HEATING` notices at night.
- The sale side uses the index: `settle_elevator` computes `risk = mycotoxinRiskIndex(moisturePct ?? 14, 20, wetHoldingHours ?? 0)`, flags `suspect = risk >= 50`, downgrades grade to `sample` and returns `mycotoxinRisk`/`mycotoxinSuspect` (`src/farmbench/tools/registry/logistics.ts:663-669,702-705,918-919`). A parallel path exists in `sell_spot` (`src/farmbench/tools/registry/markets.ts:433`).

## What is broken or missing now

- **FH-7 (Medium): the mycotoxin signal reaches the agent only at sale, not at feed time, and only on lots that already carry moisture data.** A harvested wet lot that is fed directly never triggers `assessFeedHazard` (which takes no moisture argument) or `feedHazard` (dead for catalog SKUs, stage 2). `store_grain` merely assigns an existing bu lot to a structure (`src/farmbench/tools/registry/storage.ts:1002-1027`) and does not create or inspect a wet-holding assay; the probe `store_grain {productId:'corn',...}` was rejected with `VALIDATION_ERROR` because no matching lot/structure existed.
- Grain temperature is **hardcoded** in the sale path (`20 C`, `src/farmbench/tools/registry/logistics.ts:665`) and the night path's provisional warm-grain assumption (`25 C`, `src/farmbench/engine/storage-logistics.ts:324-327`), so "warm wet storage" is not driven by actual weather for feed risk; only `harvest-moisture` work drives real moisture.
- **Citation/path drift:** the prompt names `src/farmbench/engine/storage-logistics.ts#failedStorageSpoilageFactor`, but that symbol is defined in `src/farmbench/engine/infrastructure-assets.ts:283` and merely consumed by `market-system.ts`. The `SILO_HEATING_EVENT_PROPOSAL` in `storage-logistics.ts:353+` is an explicitly unimplemented proposal, not live physics.
- No pre-feed storage hazard readout exists: `manage_storage` exposes only `estimate, prep_bin, enter_bin, dry, dry_batch, move` (probe), and observation/inventory carry no mycotoxin field (stage 1).

## Exact fixes

1. Persist a `mycotoxinRisk`/`moisturePct`/`wetHoldingHours` assay on each stored lot when `advanceWetHoldingClocks` and `siloHeatingRiskLots` fire, and surface it in `get_inventory` and `buildObservation` so the agent sees warming feed before feeding (stage 1 fix).
2. Feed that assay into `assessFeedHazard` in `feedLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:372-380`) and into `feedHazard`'s new catalog branch (`src/farmbench/engine/livestock-depth.ts:193-240`) so the health cut is triggered by storage state, not a hidden argument.
3. Replace the hardcoded 20 C / 25 C grain temperatures in `src/farmbench/tools/registry/logistics.ts:665` and the night tick's warm-grain assumption with the day's weather (`weatherForRunDay`) so "warm wet" is genuinely modelled; expose the same value to the feed path.
4. Implement or remove the `SILO_HEATING_EVENT_PROPOSAL` stub (`src/farmbench/engine/storage-logistics.ts:353+`) and correct the `failedStorageSpoilageFactor` link in `lat.md/crop-operations#Hauling and storage` and `lat.md/land-water#Farm utilities` to point at `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`.
