# Stage 5 — Profit and recurrence

**Question:** Does seed-lot revenue settle through the specialty path rather than a grain default, survive a second seed year, and hold invariants?

**Verdict: Failed (source-verified).** Technical support for growing a seed crop exists (input purchase, plant, harvest), but there is **no conditioning step and no sale/settlement path for a certified seed lot**. `SeedLotState` is minted only by `mintOrderedSeedLot` (seed purchase) and `applyPlaybookAssetEffect` (emergency replant). Harvest always produces a grain lot (`harvestToInventory` sets `productId = cropId`, no `seedLot`). No registered tool sells a seed SKU, and no scenario/driver exercises a seed year.

## Evidence matrix

| Claim | Evidence class | Source symbol / line |
|---|---|---|
| Only two `seedLot:` writers in `src/farmbench` | source-verified | `input-market.ts` 579 (`mintOrderedSeedLot`), `emergency-response.ts` 215 (replant); grep over `src/farmbench` |
| Harvest output carries no seed seam | source-verified | `harvest.ts#harvestToInventory` 912–947 (`productId: input.cropId`, no `seedLot`) |
| Seed catalog products are inputs with provisional floor prices | source-verified | `catalog/data/products/seed.json` (1c/seed floors, 45c/bu oats, 850c/lb canola, etc.) |
| Specialty sale tools settle **grain** lots only | source-verified | `markets-specialty.ts` entries: `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `get_specialty_terms`, `settle_specialty_contract` (364–) |
| No registered `sell_seed` / `condition_seed` tool | source-verified | grep of `name: '…'` across `src/farmbench/tools` |
| `settle_specialty_contract` prices a harvested lot at engine market via `marketCrop`/`marketPrice` and `settledLotPriceCents`, ignoring caller prices | source-verified | `markets-specialty.ts` 997–1196; `market-sale-paths.ts#settledLotPriceCents` |
| Repeated settlement is guarded by `settledLotIds` | source-verified | `markets-specialty.ts` 1032–1038 (`ALREADY_SETTLED`) |
| No seed-production scenario or lifecycle driver | source-verified | `runner/scenario-library.ts#SCENARIOS` / `#SCENARIO_FAMILIES`; `runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` |
| Committed reference year has no certified-seed lane and all sampled seeds unprofitable | committed-artifact | `docs/reference/scripted-year-baseline.json` as described by `lat.md/validity-evidence.md#Baselines` |
| Fines/inventory/cash post to ledger and NAV | source-verified | `engine/scoring.ts#computeNav` (architecture.md#Run scoring) |

## Complete trace

- **Public tools / exact schemas:** `order_input` (inputs, `M/A/E`, `inputActionSchema('order_input')`); `plant_field` (field_work, `'*'`, `schemaWithExtraArgs`); `activate_work_order` (scheduler, `M/A/E`); `harvest`/`harvest_field` (field_work); `settle_specialty_contract` (markets, `M/A/E`, `schemaWithExtraArgs` with ignored caller price keys); `sell_spot`, `sell_direct`, `haul_load`, `settle_elevator` — none accept a seed SKU as a saleable product. The seed SKUs in `catalog/data/products/seed.json` are purchasable inputs only; there is no output "certified seed" product with a sale price band.
- **Registration / availability:** `TOOL_REGISTRY` has one entry per name (`TOOL_BY_NAME` duplicate guard); all sale tools are provider-visible and reachable in M/A/E. No `available` predicate hides a seed-sale tool because none exists.
- **Handler:** `placeInputOrder` mints a `SeedLotState` on delivery (`input-market.ts` 858, 1109); `createPlantingWorkOrder` binds `seedLotId` into `effectData`; harvest calls `harvestToInventory` which emits a grain lot with `varietyId`/`programmeId` but no `seedLot`; specialty settlement resolves `seedChainForLot` (212–252) to read the *input* seed lot for purity/refuge evidence, then settles the **grain** lot at commodity price plus a per-bushel IP premium.
- **Engine mutation:** inventory gains a grain lot; seed input lot is consumed at planting; specialty settlement consumes the grain lot and posts cash. No step converts a harvested lot into a new certified seed lot.
- **Scheduler / Night:** crop work orders complete via `crop-completion`/`crop-zone-commit`; no Night system inspects or upgrades seed lots into a saleable seed product. `market-system.ts` settles due sales generically.
- **Persisted state / invariants:** `SeedLotState` shape at `foundation-seams.ts` 191–205; invariant checks at `invariants-foundation.ts` 140–165; no invariant requires a certified-seed output for a seed programme.
- **Observation / alert:** `get_inventory` shows grain lots; UI seed desk shows input seed lots only; no alert proposes conditioning or selling seed. The only enabled-tool hints for saved seed lead to `relicense_seed` (Planting refusal), a cost path, not a revenue path.
- **Ledger / NAV settlement:** IP premium posts to cash on the grain sale; the certified-seed premium never posts because no seed lot is ever sold. Fines post as cash losses. NAV includes inventory `valueCents` and cash via `computeNav`.
- **Exact source symbols:** `harvestToInventory`, `mintOrderedSeedLot`, `applyPlaybookAssetEffect`, `specialtyMarketToolEntries`, `settle_specialty_contract`, `settledLotPriceCents`, `seedChainForLot`, `SCENARIOS`, `LIFECYCLE_DRIVERS`.

## Technical support vs economic viability (reported separately)

| Dimension | Status | Evidence |
|---|---|---|
| Technical: buy/plant/harvest a seed crop | Supported | `order_input` → `plant_field` → `activate_work_order` → harvest path all source-live |
| Technical: condition/bag/certify a harvested seed lot | **Absent** | No tool or engine helper writes `seedLot` on a harvest lot |
| Technical: sell a certified seed lot | **Absent** | No registered sale tool for a seed SKU |
| Technical: second seed year | Not reachable as seed | Harvest is grain; year-2 seed would be a fresh input purchase |
| Economic: certified-seed revenue | **Zero / unachievable** | No sale path; catalog seed SKUs are input-only with provisional floor prices |
| Economic: IP grain premium (adjacent strategy) | Supported but separate | `settle_specialty_contract` posts IP premium on grain, not on seed |

**Finding link:** SP-02 (Critical). See [findings-and-fixes.md](findings-and-fixes.md).
