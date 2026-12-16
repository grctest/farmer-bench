# Gate 1 — Triggerable and reachable (sunflower_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); planting days 121–166 (`sunflower_flowers.json`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking.
- Cut gating: `flowerHarvestReady` (`src/farmbench/engine/flower-contract.ts:130`) requires `flowering`, `cutsThisYear < expectedCutsPerYear` and `flowerCutWindowAllows` (113) for the three windows.
- Hive: `manage_bees`; `fs25_boosted` consumed via the bee path.
- Cooler: `hold_flowers` (alias to registered `hold_produce`) → `holdFlowers` (`src/farmbench/tools/registry/storage.ts`), with `COOLER_FULL_CODE`/`COOLING_REQUIRED_CODE` (`src/farmbench/engine/infrastructure-assets.ts`).
- Sale/disposal: `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts`) → `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts:470`); `disposeFlowerLot` (680).

Persisted state: stand cut counter, bunch lots with grade/vase life, demand settlements, cooler occupancy, rotation history. Observation: field status, enterprise budget, cooler codes, frost alert. Recovery: hive, irrigation, N, re-seed, re-cool, cooler repair, cull disposal. Buyer/disposal: florist demand + cull exit. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
