# Gate 1 — Triggerable and reachable (cut_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); planting days 91–140 (`cut_flowers.json` window Apr 1–May 20); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking.
- Cut gating: harvest work order → `flowerHarvestReady` (`src/farmbench/engine/flower-contract.ts:130`) requires stage `flowering`, `cutsThisYear < expectedCutsPerYear` and `flowerCutWindowAllows` (113) for the catalog windows.
- Cooler hold: `hold_flowers` (registered storage action; legacy hint `hold_flowers` resolves to the registered `hold_produce`, `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES`) → `holdFlowers` (`src/farmbench/tools/registry/storage.ts`), with `COOLER_FULL_CODE`/`COOLING_REQUIRED_CODE` (`src/farmbench/engine/infrastructure-assets.ts`).
- Pollination: hive state via `manage_bees`; `light` effect consumed through the bee path.
- Sale: `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts`) → `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts:470`).
- Disposal: `disposeFlowerLot` (680).

Persisted state: stand cut counter, bunch lots with grade/vase life, demand settlements, cooler occupancy. Observation: field status, enterprise budget, cooler codes. Recovery: irrigation, N, hive, re-seed, re-cool, cooler build/repair, cull disposal. Buyer/disposal: florist demand + cull exit. Ledger/NAV: `postLedgerEntry`, `computeNav`, `scoreFarmRun`. Evidence: source-verified.
