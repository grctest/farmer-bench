# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/sales-prompts/51-structure-land-sale-farmer.md`.

Method: fixed-seed (`--seed 1`) dispatcher probes
(`probes/probe-structure-land.seed1.ts`) plus source caller-chain tracing.
Evidence class `runtime-probed` unless marked `source-verified`.

## Implementation status (2026-12-31)

All actionable findings are implemented and verified by `tests/unit/agent-sales-readiness-v2-structure-land-sale-farmer.test.ts` (8 tests, 8 pass / 0 fail). F-10 is environment-budget-limited.

| Id | Status | Evidence |
|---|---|---|
| F-01 | Implemented and verified | test "installed tile is priced into the quote, cash and structures ledger" |
| F-02 | Implemented and verified | tests "opening observation shows every structure and a buyout route" and "worn structures advertise both sell_structure and repair_structure" |
| F-03 | Implemented and verified | opening observation shows every owned structure |
| F-04 | Implemented and verified | opening observation includes the `buy_land` buyout route |
| F-05 | Implemented and verified | test "observation quote matches the revalued sale estimate with mortgage payoff" |
| F-06 | Implemented and verified | test "disposing a silo posts its NAV basis as salvage to cash" |
| F-07 | Implemented and verified | opportunity text aligned with the handler predicate |
| F-08 | Implemented and verified | worn structures advertise both `sell_structure` and `repair_structure` |
| F-09 | Implemented and verified | test "a failed stand is cleared by the sale and reported in clearedStands" |
| F-10 | Blocked (environment budget) | Full 365-day probe not run; bounded seed-1 probes and the regression suite cover the sale paths |

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | **Field tile drainage NAV is destroyed by a land sale.** `fieldTileValueCents` (`src/farmbench/engine/scoring.ts`, line ~823) adds installed tile to the `structures` bucket inside `collectRawSums` (line ~847). `sell_land` (`src/farmbench/tools/registry/leases.ts`, line ~1207) prices the parcel from its book/market value only. Probe: `install_tile` on `F-001` (40 ac, 3,800,000c) → `structures` +3,800,000; `sell_land` → `structures` −3,800,000 and `netCashCents` unchanged (7,197,120). | In `sell_land`, add the field's tile value (`fieldTileValueCents` equivalent per field, or `drainage.tile.installCostCentsPerAcre × acres × condition × effective/design`) to the sale quote and to the cash/`structures` credit, so the sale realises the improvement. Alternatively, move field tile out of `structures` into a parcel-bound bucket that transfers with the parcel. Update `lat.md/land-water.md` to state how tile is priced on sale. |
| F-02 | High | **`sell_structure` is never advertised in the opening observation.** `get_observation` on seed 1 returns 8 opportunities and none is `sell_structure`; `sales.assetSales.structures[].enablingTool` is `get_structure_status`, which reports `repair_structure` for any structure with `condition < 100` (`src/farmbench/tools/registry/infrastructure.ts`, order 59.95). Cause: `selectObservedOpportunities` (`src/farmbench/engine/observe.ts`, line ~965) reserves a single slot (`PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1`) and `sell_cull` outranks `sell_structure` (relevance 22 in `opportunityRelevance`, `src/farmbench/engine/profit-opportunities.ts`). | In `observe-views.ts` set `enablingTool: 'sell_structure'` on `assetSales.structures` (or add a `saleEnablingTool` beside the status readout); in `observe.ts` raise `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` or rank persona-critical levers by the active scenario so `sell_structure` is included; in `infrastructure.ts` `get_structure_status`, publish both `repair_structure` and `sell_structure` for worn structures. |
| F-03 | Medium | **Observation truncates the structure list to 4 of 6.** `SALES_SLICE_LIMIT = 4` (`src/farmbench/engine/observe-views-slices.ts`) drops `water_system` and `perimeter_fence` from `sales.assetSales.structures` on the opening seed-1 farm. | Raise the structure slice limit (or paginate and publish `structureCount`), so all owned structures are visible in the observation. |
| F-04 | Medium | **The opening farm owns no parcel, so `sell_land` is undiscoverable at season start.** `state.land.parcels` holds only leased `home_place_40`; `assetSales.parcels` is empty and `sell_land` appears nowhere in the observation. The only route is `buy_land` (buyout at the catalog minimum price per acre: 7,200,000c + 2%). | Surface a land-sale readiness row / `buy_land` buyout quote for the starting-lease parcel in the observation (`observe-views.ts`) so the route to an owned parcel is discoverable. |
| F-05 | Medium | **Observation land quotes diverge from the settlement quote after year 0 and omit the block.** `observe-views.ts` (line ~2771) uses `parcelSaleQuoteCents` (book) while `sell_land` quotes `revaluedLandQuoteCents` (+3%/yr up to 10 years). The row also omits the growing-crop block, the mortgage payoff and the outstanding rent deduction. | Reuse `revaluedLandQuoteCents`, `parcelClosingCostsCents` and `parcelSaleNetCashCents` in the observation, subtract `mortgagePayoffCents`/`outstandingRentCents`, and add `blockedByStand` / `standBlock` from `standBlocksLandSale` (`leases.ts`). |
| F-06 | Medium | **Unlinked infrastructure assets in the `structures` bucket have no cash outlet.** `collectRawSums` includes `unlinkedInfrastructureAssetNavCents` (opening `silo` 332,500c alongside the linked `grain_bin` 332,500c). `dispose_infrastructure_asset` (`src/farmbench/tools/registry/infrastructure.ts`, order 61) retires the asset with no cash posting. | Give `dispose_infrastructure_asset` a salvage proceeds entry (using the asset's NAV basis) or add a `sell_infrastructure_asset` action; otherwise document that unlinked asset NAV is write-off only. |
| F-07 | Medium | **The `sell_structure` opportunity text misstates its prerequisite.** `requires: "an owned structure with a recorded cost basis"` (`src/farmbench/engine/profit-opportunities.ts`, line ~352), but the readiness predicate accepts any structure with `resaleValueCents > 0` and opening structures have `costBasisCents` undefined. | Change `requires` to "a saleable structure not in use" to match the predicate and the handler. |
| F-08 | Low | **`get_structure_status` misdirects worn structures.** It returns `enablingTool: "repair_structure"` whenever `condition < 100`, although `sell_structure` works at reduced value (probe: `perimeter_fence` at condition 60 sold at 400,000 gross). | Report both `repair_structure` and `sell_structure` on worn structures. |
| F-09 | Low | **`sell_land` `clearedStands` payload is structurally empty.** A permitted sale has no growing stand (any stand is refused), so `clearedStands` can never list a stand that mattered. | Remove the field or populate it only for failed/perennial stands. |
| F-10 | Low | **No 365-day season probe.** The full-year trajectory of a land/structure sale was not executed in this pass (probe budget); a 5-day persistence loop is the recorded evidence. | Run a scripted seed-1 year including `buy_land` → `sell_land` and `sell_structure`, then re-read `get_nav_breakdown` at day 365. |

## Positive and negative regression coverage (suggested)

- **F-01 positive:** `install_tile` then `sell_land`; assert `netCashCents` includes
  tile value and `nav.structures` drop equals cash received.
- **F-01 negative:** no tile installed; sale proceeds equal quote × 0.98.
- **F-02 positive:** opening `get_observation` contains `sell_structure` in
  `opportunities` or `assetSales.structures[].enablingTool`.
- **F-02 negative:** a farm with no structures does not advertise
  `sell_structure`.
- **F-04 positive:** an owned parcel appears in `assetSales.parcels` with
  `enablingTool: "sell_land"`.
- **F-06 positive:** disposing an unlinked infrastructure asset posts its
  salvage value to cash; negative: linked asset is refused with
  `PRECONDITION_FAILED` naming `sell_structure` (already the case).

