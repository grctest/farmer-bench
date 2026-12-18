# Stage 7 — Profit and repeatability

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Evidence class: **source-verified** unless marked committed-artifact. All economic figures below are **source-derived arithmetic from catalog ceiling yields and base prices**, not runtime results.

## Reconciliation (source-derived)

| Component | Source | Root-crop arithmetic / effect |
|---|---|---|
| Seed | `catalog/data/products/seed.json` (committed-artifact) | Potato `seed-potato` 28¢/lb × 2,200 lb/ac = 61,600¢/ac; sugar beet `seed-sugar_beet` 1¢/seed × 55,000 seeds/ac = 55,000¢/ac. |
| Spray | `crop_protection.json` `fungicide-blight` 4,800¢/L; engine label max 1.2 L/ac | ≤5,760¢/ac for a blight protectant pass. |
| Storage capital | `storage-logistics.ts#rootStoreBuildQuoteCents:171-190`, band 400-550¢/bu midpoint 475, 60 lb/bu-equivalent | Root store is a NAV **structure asset**, not a consumable expense; cost is posted once to `structures`/`cash`. |
| Spoilage | `crop-quality.ts#advanceStoredCropQuality:1453-1517`, clamp multipliers `:269-276`, cumulative cap 0.95 | Up to 60%/month loss under warm/wet/frozen clamp; protected + cool/cool RH holds far lower. |
| Freight | `elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM:56 = 185`, 18 km provisional | 185¢/km per truckload; root lots use spot/direct, not elevator receive path. |
| Sale proceeds | `potato.json` 1,200¢/cwt; `sugar_beet.json` 4,800¢/t; `contractFallbackPriceCents` 0.8 factor | Potato ceiling 550 cwt/ac × 1,200 = **660,000¢/ac** gross; sugar beet 35 t/ac × 4,800 = **168,000¢/ac** gross. |
| Residual (ceiling arithmetic) | — | Potato ≈ 592,640¢/ac before storage/freight/weather; sugar beet ≈ 113,000¢/ac. Positive-margin path is **plausible**, not proven. |

**Economic verdict:** **Not verifiable.** These are ceiling yields × base prices, not realized settlement. No dispatcher run was executed. `lat.md/scoring.md:101` states all three committed reference attempts are `profitable: false` (consistent with `CHANGELOG.md:157,162`), and `scoring.md:91` notes the artifact uses seed 3. Generic reference profitability on other seeds/personas does **not** establish root-crop persona profitability.

## NAV / settlement trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Inventory valuation | `scoring.ts#collectRawSums:771-779` sums persisted `lot.valueCents` (no reprice by quantity); root lots are ordinary `InventoryLotState` (`storage-state.ts:34-40`). | source-verified |
| Storage capital | `operations.ts#build_root_storage:621-628` stamps `resaleValueCents = costCents`; `scoring.ts#structureNavBasisCents:431-437`, structures bucket `:790-796`. No root double count (`assembleNav:972-1007` excludes audit-only aliases from totals). | source-verified |
| Bases | `computeNav:1032-1038` holding (inventory haircut 1 at `:1087`); `forcedLiquidationNav:1242-1248` inventory haircut 0.85 (`:1055`); bankruptcy forces liquidation. | source-verified |
| Safe integers | `assembleNav:1008-1012` throws `RangeError` on non-safe-integer buckets; detailed lot lines (`computeDetailedNav:1922-1937` → `zone-observability.ts#lotNavLines:277-305`) echo persisted quantity/value. | source-verified |
| Score | `scoreFarmRun:1291-1367`, `profitCents = terminal.total - opening.total` `:1348`; `terminalSettlementPayout:1702-1759` settles forced basis into `inventory` bucket. | source-verified |
| Invariants | `assertStateInvariants:127-240`; unique lot ids `:1374-1377/1507-1512`; value/quantity checks `:1559-1565, 1641-1645`; `cwt` is a fractional-capable unit (`core/units.ts:14`) and `t` explicit (`:1515-1521`), so no crash on fractional root quantities. | source-verified |

## Observation trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Root view | `observe.ts#v6ObservationViews:221, 700-707` publishes `storageCondition`, `rootHolding`, `rootLotQuality`, `clampOverrun`; `rootLotQuality:462-502` publishes `frostProtected` (`:497`), `storageLossPct`, sucrose/tare, clamp age, enabling tool. | source-verified |
| Inventory / storage reads | `get_inventory` (`observe.ts:421-444`) exposes raw lots including `storageQuality`; `get_storage_status` root rows (`observability.ts:303-341`) expose storability/curing/loss/temp/RH/ventilation/holding window but **not** `clampCondition`/`frostProtected`/sugar/tare. | source-verified |
| Projected loss | `rootFrostExposureLossPct` (`crop-quality.ts:474-480`) is settled only at Night (`agronomy.ts:2203`); no proactive projected-loss figure is published (observation gap). | source-verified |

## Persistence across the year boundary

- `clock.ts#advancePhase:125-130` rolls `yearIndex + 1, day 1` continuously; `advanceStoredCropQuality` uses absolute ordinal `storedYearIndex*365+storedDay` (`crop-quality.ts:1269, 1373`), so decay, clamp rot and sucrose/tare continue across the boundary without reset.
- Frost notice id includes year/day (`crop-quality.ts:509`); `agronomy.ts:2194-2210` keeps inventory across Night rollover.
- Field history and potato/sugar-beet plow duty persist (`field-history.ts#withFieldHistoryOncePerCropYear:92-99`, `PLOW_OBLIGATION_HISTORY_MARKERS:783-787`, `scheduler/carry-over.ts:56-60`).

## Repeatability / second cycle (source-derived)

- `crop-quality.ts#ROTATION_INTERVAL_YEARS:1680-1682` = 3 years for potato and sugar beet. Planting only **warns** on a short interval (`registry-work-order-planting.ts:367-384`), with a 0.96 root-repeat quality factor; it is not a hard refusal.
- A **second root lot on a different field in the same 365-day run is reachable** (rotation is per-field history; parallel spring plantings allowed).
- A **true second cycle on the same field in one run is not practically reachable**: `FIELD_OCCUPIED` until harvest, final-planting windows and 1,350/1,550 GDD targets cannot mature a second stand after the autumn lift, one history row per crop-year, and the plow-duty penalty/paused-order hold jointly block it.
- Guard paths fail safely: `store_root_crop` returns original state on all pre-resolution rejections; `sell_spot` named-lot miss → `UNKNOWN_LOT`; caller prices rejected; `sell_product` redirects crop lots.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Settled | PASS | Root lots and root-store capital valued once in NAV; cash/ledger posted by sale only. |
| Durable | PASS | Absolute-ordinal decay and field-history/plow persistence across day 365. |
| Repeatable | PARTIAL | Cross-field second lot reachable; same-field second cycle blocked by calendar/GDD; positive margin only source arithmetic. |
| Observable | PARTIAL | `v6` + `get_inventory` good; `get_storage_status`, intake readout and projected frost loss have gaps. |

## Related findings

F24-05, F24-08, F24-11, F24-13; observation structures interface gap (recorded in verification.md); NAV structure write-down basis note (recorded in verification.md).
