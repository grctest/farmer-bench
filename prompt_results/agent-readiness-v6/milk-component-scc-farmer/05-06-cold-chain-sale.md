# Stages 5-6 - Cold chain and sale

Fixed setup: seed 42, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; claims **source-verified** unless labelled otherwise.

## Stage 5 - Cold chain

`advanceHerdForTick` calls `dairyTankTick` every Night (`src/farmbench/engine/livestock-tick.ts:1528`). `nextTankTempC` (`src/farmbench/engine/dairy-operations.ts:209-250`) leaks ambient heat toward the tank, adds a flat rise on cooler failure, removes the serviced cooler's capacity otherwise, and never goes below the 3 C target or above ambient. `tankDumpShare` (`:641-655`) grades 0 at <= 4 C to a full dump at >= 9 C, `tankDumpNotice` (`:700-719`) emits `WARM_TANK` or `COOLER_FAILURE` only at Night with milk present, and `milkAndBlock` (`:786-840`) blocks the sale on `TEMPERATURE` above 4 C. Paid recovery exists: `manage_dairy action=cool_tank|service_cooler` at published costs (`COOL_TANK_COST_CENTS` 900, `COOLER_SERVICE_COST_CENTS` 4,500, `:297-300`), with `servicedCoolerCapacityCPerTick` sized to ambient (`:286-295`). A bound bulk tank contributes capacity only when delivered, serviceable and not grounded, and lapses 40% capacity without thermostat calibration (`:593-639`).

| Anchor | Owner symbol | Evidence | Result |
| --- | --- | --- | --- |
| Per-tick temp | `nextTankTempC` | source-verified | Ambient leak, failure rise, recovery |
| Graded dump | `tankDumpShare` | source-verified | 4 C safe, 9 C full dump |
| Notice | `tankDumpNotice` | source-verified | Night-only, code-specific |
| Block | `milkAndBlock` | source-verified | Sale blocked above 4 C |
| Recovery | `cool_tank`/`service_cooler` | source-verified | Priced actions |
| Tank condition | `bulkTankCoolerCapacityCPerTick` | source-verified | Serviceable/calibrated capacity |

## Stage 6 - Sale

Collection mints a raw milk lot at catalog value with component pricing deferred to settlement; the persisted tank temperature gates the batch and a caller `tankTempC` is only echoed (`registry-livestock.ts:1614-1675, 1759-1795`). `sell_product product=milk` reads the settled lot quality, applies `milkOutletBlock` for processor and every alternate outlet (donation, feed diversion, custom slaughter, insurance, salvage, collateral) with the same grade/SCC/temperature truth, rejects caller override keys, then applies `milkAndBlock` and posts one settlement (`src/farmbench/tools/livestock/registry-livestock-sales.ts:845-960`; `src/farmbench/engine/dairy-operations.ts:840-889`). Withdrawal comes from `checkLivestockSaleAllowed`/`matchingWithdrawalActive`, and the shared `livestockSaleGate` covers other species.

| Anchor | Owner symbol | Evidence | Result |
| --- | --- | --- | --- |
| Collect gate | `milkAndBlock` + persisted tank | source-verified | Caller thermometer cannot downgrade |
| Outlet gate | `milkOutletBlock` | source-verified | All outlets share thresholds |
| Caller overrides | `MILK_OUTLET_OVERRIDE_KEYS` | source-verified | Grade/price/buyer refused |
| Withdrawal | `checkLivestockSaleAllowed` | source-verified | Treatment ticks |
| Settlement | `sellLivestockProduct` | source-verified | One multiplier, one cash post |
