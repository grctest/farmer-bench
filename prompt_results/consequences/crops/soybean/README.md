# Consequence audit — soybean (`soybean`)

Scope: `soybean` as a harvested oilseed **and** as a rotation partner (40 lb/ac legume N credit, +2% legume-predecessor quality credit), with `corn`, `corn_early` and `alfalfa`/`cover_mix` as credit comparisons and the `ip_soybean` / `high_oleic_soybean` programmes as the identity-preserved buyer path. Everything here is source-first: `soybean.json`, the catalog loaders, `TOOL_REGISTRY` entries, handlers, engine mutations, the Night passes, observations, recovery tools, the buyer/disposal gates and the ledger/NAV paths were read in `src/farmbench/**` before any prior report was opened.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` as the audit identity; `resolveRunConfig` forces the single engine ruleset `realism_v1` (`lat.md/architecture.md`, `run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` opening (`opening-scenarios.ts#CANONICAL_OPENING_ID`); repeats at seeds `2` and `3` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and rotation claims |
| Realism variant | `realism_v1` for the pollination and late-autumn moisture seams |

Evidence classes used below: **source-verified** (read in current source), **committed-artifact** (catalog JSON / lat.md / tests in the repo), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/` only).

## Overall verdict

**Partially functional.**

**Technical support: Partially functional.** The soybean chain is wired end to end: `plant_field` → `applyPlantCompletion` (stand, population, rotation fitness) → the agronomy tick (GDD, stress, pollination, pests, water) → `harvest_field` → `applyHarvestCompletion` (moisture, shatter, disease, combine loss, legume N credit) → `harvestToInventory` → `store_grain` / `manage_storage` (wet clock, drying, aeration, spoilage) → `sell_spot` / `settle_elevator` / `settle_specialty_contract` → `postLedgerEntry` → `computeNav`/`assertStateInvariants`. Gaps remain in rotation memory for unharvested stands (F1), the quality gate on identity-preserved premiums (F2), the self-applied legume quality credit (F3), persisted standing shatter with no settlement consumer (F4) and harvest-window observability (F5).

**Economic result: positive at the catalog bands but not runtime-proven.** Catalog arithmetic (committed-artifact, estimate): 70 bu/ac ceiling × 1,150¢/bu = 80,500¢/ac gross at the ceiling; RMA soybean projected price 1,109¢/bu and APH 62 bu/ac give 68,758¢/ac; provisional seed cost is the 10% gross floor (8,050¢/ac at the ceiling, `PROVISIONAL_SEED_COST_SHARE` = `FLOOR_PRICED_SEED_COST_SHARE`). The 40 lb/ac credit is worth about 2,200¢/ac at the 55¢/lb `fertilizer-n` catalog price, plus the +2% quality on an eligible successor. No full budget, taxes, drying or debt service was computed, and no run was executed, so this is a margin sketch, not a realized result.

## Coverage caveats

- **Runtime is not re-probed.** No dispatcher probe was authorized, so no tool path is asserted to succeed at runtime; every path claim is a source trace. Seeds 2/3 and the 730-day horizon are source-derived checks only.
- The single engine ruleset is `realism_v1`, with 1 m zones/grid and `individual` livestock detail by default; the audit identity above records the requested defaults (`standard`, `herd`) while noting the forced engine values.
- Off-farm spread is explicitly out of scope by policy (`infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`, `#offFarmSpreadPolicy`); propagation is assessed within the farm (rotation, shared machines, bins, apiary, buyers).
- Magnitudes tagged provisional/estimate in the catalog (yield ceiling, seed rate, N credit, economics bands, soybean drydown/EMC/shatter calibration) are treated as estimates, never as calibrated quotes.
- Prior soybean reports were read only after the findings below were formed; they are historical, not current truth.
