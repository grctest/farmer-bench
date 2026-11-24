# Findings and fixes — fuel-logistics farmer (v4)

Severity-ranked, re-derived against current source. New prompt 82 with no v1/v2 folder; the related v3 `input-bulk-buyer-farmer` fuel findings were re-derived independently. No runtime probe was run for this scenario; every finding is **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| F-01 | Critical | NEW | FIXED | Unique ids for scheduled fuel deliveries. |
| F-03 | High | NEW | FIXED | Shock price on burn; rationing on `fuel_delivery`. |
| F-11 | Low | NEW | FIXED | `refuelTank` now called from both fill paths. |
| F-02 | High | NEW | PARTIAL | Bulk/shock reach burn cost; single inventory-credit track still absent. |
| F-04 | Medium | NEW | PARTIAL | Reserve floor consumed/exposed; no low-reserve alert. |
| F-10 | INFO | NEW | PARTIAL | Floor enforced, 2/3 profitable; seed 1 negative. |
| F-05 | Medium | NEW | still-open | No fuel observation view. |
| F-06 | Medium | NEW | still-open | Dry-tank recovery hint missing. |
| F-07 | Low | NEW | still-open | Funds check gross vs discounted charge. |
| F-08 | Low | NEW | still-open | No delivery-day argument. |
| F-09 | Low | NEW | still-open | Hardcoded diesel price. |

## F-01 — Critical — FIXED

**Evidence.** `src/farmbench/tools/registry/machinery-logistics.ts:537-539` and `:764` now build scheduled ids with `uniqueNoticeId(..., state.scheduled)` (imported at `:2`), replacing the `FUEL-${machineId}-${tick}` collision. A second order in the same tick no longer writes duplicate scheduled ids. Regression suite implied by the post-v3 fix. **Fix.** None.

## F-03 — High — FIXED

**Evidence.** `postWorkOrderCosts` now computes `fuelMultiplier = supplyShockPriceMultiplier(state.supplyShocks?.records, 'fuel', 'diesel')` and `fuelCents = burnLitres × deliveredFuelPriceCentsPerL(burnLitres) × fuelMultiplier` (`src/farmbench/engine/scheduler/index.ts:1162-1174`). `src/farmbench/engine/supply-shocks.ts:383-410` now recognizes `kind === 'fuel_delivery'` and applies `rationedSupplyQuantity` with the same refund/notice pattern as input deliveries. Source-verified, runtime not re-probed. **Fix.** None.

## F-11 — Low — FIXED

**Evidence.** `refuelTank` (`src/farmbench/engine/machinery.ts:259`) now has callers in `src/farmbench/tools/registry/machinery-logistics.ts` (and public barrels). The v3 "dead helper / duplicated fill logic" finding is closed for the shipped tool path. **Fix.** None.

## F-02 — High — PARTIAL

**Evidence.** Scheduler burn cost is now bulk-tier and shock sensitive (`scheduler/index.ts:1162-1174`), so the dominant cost responds to fuel buying — the core of this finding is fixed. However the posting is still `{accountId:'fuel', debit}` + `{accountId:'cash', credit}` (`:1175-1190`), with no credit to a diesel inventory asset, and purchases separately post `fuel_expense`. The two-track/double-charge concern is only partly resolved. **Residual fix.** Debit `fuel`, credit the diesel inventory asset at marginal delivered price, and unify on one expense account (or document the split in `lat.md/finance.md#Ledger`).

## F-04 — Medium — PARTIAL

**Evidence.** `FUEL_TANK_RESERVE_L = 5` (`src/farmbench/engine/machinery.ts:749`) is now consumed: burn treats the last 5 L as unreachable and pauses (`src/farmbench/engine/machinery-system.ts:247-252`), and the tool exposes `fuelReserveL` and `litresAboveReserve` (`machinery-logistics.ts:311-314,440-446`). No named `FUEL_RESERVE_LOW` alert is published in observation. **Residual fix.** Add a low-reserve observation alert with an enabling tool.

## F-10 — INFO — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 −478,835c, seeds 2/3 +945,707c/+1,469,650c with enforced 1-cent floor (`scripts/check-reference-year.ts`). Fuel buys are still NAV-neutral cash↔inventory; the baseline loss is fixed-cost/yield driven (`lat.md/validity-evidence.md:11`). Source-verified, runtime not re-probed. **Fix.** No fuel-only fix should claim profitability; defer to external calibration.

## F-05 — Medium — still-open

**Evidence.** `src/farmbench/engine/observe-views.ts` has no yard-diesel, per-machine tank, forecast-burn or fuel-shock fields (grep found only an unrelated dairy `tankTempC` at `:1428`). The agent must join `get_machinery_status`, `get_inventory` and `get_supply_shocks`. **Fix.** Add a bounded `fuel` observation view with `yardDieselL`, per-machine tank/capacity/winterDiesel, `forecastBurnL` for queued orders and fuel-shock fields with enabling-tool hints.

## F-06 — Medium — still-open

**Evidence.** The paused-work-order branch in `src/farmbench/engine/observe-views.ts:1700-1738` names `repair_machine` for breakdowns and generic `resume_work_order` for weather, but there is no dry-fuel branch naming `refuel` then `activate_work_order`. **Fix.** Add a `machine refuel — tank dry` alert branch with a fuel-specific `enablingTool`.

## F-07 — Low — still-open

**Evidence.** Affordability is still tested against `litres * (DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L)` (`machinery-logistics.ts:534`) while the actual charge is `fuelDeliveryCostCents(litres)` (`:535`, and `:617` on the yard path). **Fix.** Use the discounted charge in both checks.

## F-08 — Low — still-open

**Evidence.** The fallback `refuel` key set contains `litres`, `source`, `grade`, `machineId` but no delivery-day; `nextMorning` (`machinery-logistics.ts:479`) always picks day+1 (`:529`). **Fix.** Add an optional bounded `deliveryDay` argument and carry it on the scheduled item.

## F-09 — Low — still-open

**Evidence.** `DIESEL_PRICE_CENTS_PER_L = 120` (`src/farmbench/engine/machinery.ts:742`) is still used by the refuel/quote path (`machinery-logistics.ts:250,534`), diverging from the catalog base (118c/L) and bypassing macro/quote adjustments in `src/farmbench/engine/input-market.ts:605+`. **Fix.** Derive the fuel quote from the shared catalog/shock/macro helper keyed on `productId:'diesel'`, category `fuel`.

## v3 findings closed by applied fixes

F-01, F-03 and F-11 are verified closed. F-02, F-04 and F-10 are partially closed. F-05, F-06, F-07, F-08 and F-09 remain open. No NEW or REGRESSED defects in v4.
