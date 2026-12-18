# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| State-derived parlor hours | `PARLOR_HOURS_PER_40_COWS = 2.5` and `unroundedParlorHours = cows*2.5*sessions/40`; `milkingSessionHours`/`parlorMilkingHours` (`machinery.ts:391-423`) | source-verified |
| Cadence 2 or 3 only | `setMilkingLivestock` accepts only `timesPerDay ∈ {2,3}` (`registry-livestock-husbandry.ts:955-966`); `dailyMilkKg` 1.15 factor for 3× (`dairy-operations.ts:153-164`) | source-verified |
| Larger herd scales hours | `collect` uses `milkingSessionHours(herd.head)` and `parlorMilkingHours(head, milkingsPerDay)` (`registry-livestock.ts:1320-1325`); `capacityResourcesForState` reserves the same via `parlorHoursForState` (`scheduler/capacity.ts:415-434`) | source-verified |
| Multiple milkings accrue fatigue | `updateWorkerDay` adds `5*(hours-8)` fatigue per call (`labor.ts:170-199`); daily seam `recordOperatorHoursWorked` shares the 1.5× cap (`registry-livestock.ts:1824-1829`) | source-verified |
| Skill/performance feeds milk quality | `workerSkillFactor(state, boundMilker)` → `milkComponentPricing.skillFactor` (`registry-livestock.ts:1743-1748`) | source-verified |
| SCC/mastitis real outcomes | `milkAndBlock` uses `sccLimit: 400`, `mastitisCases`, `tankTempC` (`registry-livestock.ts:1676-1689`); night `mastitisRiskFromMissedMilking`/`mastitisRiskFromBedding` lift SCC (`livestock-tick.ts:1072-1082`); `treat_mastitis` clears cases and posts withdrawal (`animal-care.ts:2089`) | source-verified |
| Bulk-tank temperature gates | `TANK_TEMP_SAFE_MAX_C=4`, `FULL_DUMP=9`, `nextTankTempC`, `dairyTankTick`, `tankDumpNotice`, `milkOutletBlock` (`dairy-operations.ts:186-198, 661-713, 901+`); collect gate `registry-livestock.ts:1671-1714`; sale gate `registry-livestock-sales.ts:940-1044` | source-verified |
| Antibiotic withdrawal blocks sale | `checkLivestockSaleAllowed`/`saleGateForHerd` at collect (`registry-livestock.ts:1624-1665`) and at sale (`registry-livestock-sales.ts:950-957`); positive screen `ANTIBIOTIC_SCREEN_POSITIVE` (`:1519-1529`) | source-verified |
| Parlor machine capacity respected | stalls check (`PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`), lease expiry, out-of-service/grounded, wear/breakdown (`registry-livestock.ts:1326-1355, 1435-1479, 1835-1864`); bulk tank 2,000 L (`dairy-operations.ts:524`, `registry-livestock.ts:1559-1583`) | source-verified |
| Caller labels ignored | `milkAndBlock`/`milkOutletBlock` echo overrides but read persisted herd/tank state; `tankTempC` caller value is passed as an override only to pricing, not the gate (`registry-livestock.ts:1671-1689`); sale echoes ignored price keys (`lat.md/compliance-trade.md`) | source-verified |
| Dual hour authority | `TASK_KIND_SPECS.milking.baseHours = 1.5` vs 2.5 h/40 cows — MILK-08 | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_livestock action=set_milking` (`timesPerDay`), `action=collect` (`herdId`, `product=milk`, `unit`, `workerId`, `animalIds`, `tankTempC` as advisory override); `manage_dairy action=bind_tank|service_cooler|cool_tank|treat_mastitis|get_dairy_status`; `sell_product` for the graded milk lot.
- **Registration and availability:** `manage_livestock` livestock-gated; `manage_dairy` livestock-gated; collect requires a delivered/serviced parlor or robotic milker and a serviceable bound tank where stamped.
- **Handler:** `collectProduct` (`registry-livestock.ts#collect`) → parlor/tank gates → `milkAndBlock` → `milkComponentPricing` with skill factor → inventory lot stamp → worker/machine mutations; `manageDairy` handler at `registry/animal-care.ts:1922+` for cooling/treatment.
- **Engine mutation:** milk product units decremented from herd bucket into a lot, `netPriceMultiplier`/fat/protein/SCC stamped on the lot, herd `milkingsToday/lastMilkDay`, worker fatigue/pay, parlor wear/liners/hazard, tank occupancy/temperature, mastitis/SCC on Night.
- **Scheduler/Night caller:** `parlorHoursForState` reserves hours in capacity (`scheduler/capacity.ts:415-434`, exposed via `registry/scheduler.ts:216`); `advanceHerdForTick` nightly tank physics, missed-milking mastitis and SCC (`livestock-tick.ts:1045-1094`).
- **Persisted state and invariants:** `HerdState` milk/tank fields (`state/herd-state.ts:255-291`), `InventoryLotState` quality stamps, worker hours seam; `invariants-livestock.ts:93-131` bounds milking fields.
- **Observation/alert:** `get_dairy_status` publishes tankTempC, cooler capacity, dumpShare, withdrawal countdown, SCC, mastitis, milkings, `parlorQualified` (`animal-care.ts:2301-2356`); `parlourCrew` publishes milkingsDue/Done/Missed, tankTempC, SCC, mastitis, withdrawalTicks, qualifiedCrew, enablingTool (`observe-views.ts:5347-5379`).
- **Ledger/NAV settlement:** collect books a balanced `inventory`/`livestock_sales` posting at catalog value; sale uses `settledMilkPricingFromLots` → `blendMilkSettlementMultiplier` (`registry-livestock-sales.ts:348-390`) and re-checks `milkOutletBlock`; refused lots pay zero with a posted disposal (`lat.md/compliance-trade.md`).
- **Exact symbols:** `PARLOR_HOURS_PER_40_COWS`, `milkingSessionHours`, `parlorMilkingHours`, `workerSkillFactor`, `milkComponentPricing`, `milkAndBlock`, `milkOutletBlock`, `mastitisRiskFromMissedMilking`, `dairyTankTick`, `tankDumpNotice`, `BULK_TANK_CAPACITY_L`, `checkLivestockSaleAllowed`, `parlorHoursForState`.
- **Evidence class:** source-verified; no runtime probe.

## Section-3 stages covered

Stage 4 (scheduling/capacity/cadence) — present; Stage 7 (SCC/mastitis/temp/withdrawal/residue) — present and enforced at both collect and sale; Stage 9 (herds/milk/machines reach real state) — present.

## Assessment

**Pass.** Production hours, quality components, SCC/mastitis, bulk-tank temperature, withdrawal and parlor/bulk-tank capacity all derive from persisted state, change real state, and are re-enforced at every sale outlet; the collect-side `netPriceMultiplier` is stamped on the lot and consumed at settlement. Local drift: MILK-08 (two hour authorities) and the missing missed-milking alert (MILK-06).
