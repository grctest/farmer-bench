# Stage 6 — Observation and alerts

## Scope

Verify the status/scouting tools and `buildObservation` disclose inventory, rate, window and the next enabling tool; a hidden expiry or empty inventory is agent friction.

## Verdict

**Partially functional.** Inventory, quotes, population bands, variety rankings, field establishment factors, in-transit orders and pending deliveries are all readable. Remaining friction: `get_crop_guide.varieties` omits catalog varieties (F-S4), `buildObservation` does not carry the `SEED_INVENTORY_SHORTAGE` alert (only `get_input_market` does), the zoned target population is null immediately after planting (F-S3), and planting-window deadlines only surface for fields with a crop in zones/history.

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `get_inventory` read-only, phase `*` | `observe.ts:478` | source-verified | Pass |
| Exposed | `get_input_market` read-only, phase `*` | `markets.ts:2531` | source-verified | Pass |
| Exposed | `get_seed_population_guide` read-only, phase `*` | `w3-read-tools.ts:352` | source-verified | Pass |
| Exposed | `get_variety_ranking` read-only, phase `*` | `observe.ts:1702` | source-verified | Pass |
| Exposed | `get_crop_guide` read-only, phase `*` | `observability.ts:1824` | source-verified | Pass |
| Exposed | `get_field_status` read-only, phase `*` | `observability.ts:504` | source-verified | Pass |
| Reachable | Observation/read tools need no domain/cash prerequisite | `availableToolsForState` (no gate on these entries) | source-verified | Pass |
| Executed | Inventory read returns lots with unit, quantity, value, seedLot | `observe.ts:478` paging | source-verified | Pass |
| Executed | Market read returns base seed quote with unit/provenance/stock/ETA | `market-input-quote.ts#inputMarketQuote` | source-verified | Pass |
| Executed | Input extras carry in-transit cents, scheduled count, seed shortage alerts | `market-input-read.ts#inputMarketExtras`; `input-market.ts#inputMarketObservation` | source-verified | Pass via `get_input_market` |
| Executed | Field read carries populationFactor, seedQuality, target, band | `w3-read-tools.ts#establishmentBlockFor`; `observability.ts:1227` | source-verified | Pass |
| Effective | `buildObservation` lists pending seed deliveries | `observe.ts:467` and `:4036` (`pendingInputs`); `observe-views.ts:7011` | source-verified | Pass |
| Effective | `buildObservation` surfaces active seed-shortage alerts | no caller of `inputMarketObservation` in `observe.ts` | source-verified | **Gap** (friction, no alert) |
| Effective | `get_crop_guide` lists the variety choices for a crop | `observability.ts:1958` | source-verified | **Fail** for 4 crops (F-S4) |
| Effective | Planting window visible | `get_crop_guide` (`planting.window`, `optimal_window`, `finalPlantingDay`); `outsideCatalogWindowWarning` in `plant_field` result | source-verified | Pass |
| Effective | Planting window deadline | `work-order-planning.ts#plantingWindowDeadlines` → `get_upcoming_obligations` (`finance.ts:1232`) | source-verified | Partial — requires a crop in `zones`/`history` |
| Observable | Every response carries a `basis` and `enablingTool` | `w3-read-tools.ts`, `observe-views.ts` conventions | source-verified | Pass |
| Observability | F-S3: `targetPlantsPerAcre` present at booking | `plant_field` → `get_field_status` before first agronomy tick | source-verified | Fail on zoned path |

## Trace

1. **Inventory.** `get_inventory` paginates `state.inventory`; a seed lot carries `productId` (`seed-corn` or `seed-corn::corn_full_110rm`), `unit`, integer `quantity`, `valueCents`, and the nested `seedLot` (germination, vigor, purity, storage, harvestYear, certified, germTest stamps).
2. **Market.** `get_input_market` maps every catalog product through `inputMarketQuote` and appends `inputMarketExtras` = `inputOrdersInTransitCents`, `scheduledInputOrders`, and `seedShortageAlerts`. A `seedShortageAlerts` row names the work order, missing product, required/available quantity and `enablingTool: order_input`.
3. **Population and variety reads.** `get_seed_population_guide` prints the catalog band, planted/final-stand seeds/ac and acceptance; `get_variety_ranking` prints engine+catalog ranks with `assumptions` (`remainingGdd`, `frostRisk`, `soilClassYieldMultiplier`, `catalogVarietiesIncluded`).
4. **Field read.** `get_field_status` includes the establishment block (`populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `seedPopulationBand`), the water budget, and the irrigation window.
5. **Observation.** `buildObservation` exposes `pendingInputs` (productId, quantity, dueDay, dueYearIndex) and per-field stands; it does **not** call `inputMarketObservation`, so seeded shortage alerts are only on `get_input_market`.
6. **Windows.** `get_crop_guide` publishes catalog planting/optimal windows, the RMA final planting day and windows; the `plant_field` result carries `plantingWindow`. `plantingWindowDeadlines` produces a deadline only for fields with a crop id in `zones` or `fieldHistory`, so a bare opening field only gets the window from the guide, not from `get_upcoming_obligations`.
7. **Recovery pointers.** `plant_field` shortage → `enablingTool: order_input`; licence breach → `enablingTool: relicense_seed` (but see F-S5); late-crop help → `get_replant_advice`; frost refusal names `plant_field`/advice.

## Findings touching this stage

- F-S4 (Medium) — `get_crop_guide.varieties` hides catalog-only varieties.
- F-S3 (Medium) — zoned target population null until the first agronomy tick.
- F-S6 (Medium) — seed-SKU realism table has no calibration data to disclose.
- (Observation) the seed-shortage alert is available only from `get_input_market`, not from `buildObservation`.

