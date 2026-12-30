# Stage 8 — Harvest timing: right, too early, too late

## Scope

Verify the Sep 20 – Oct 20 harvest window, 16–22 % field moisture band, ideal 15–16 %,
safe 15 %, 35 °C drying-air ceiling, and that dry-down / moisture loss / dockage are
consumed at settlement and observable before booking.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Harvest window Sep 20 – Oct 20 | source-verified | `dry_bean.json#harvest.window`; `tools/registry-work-order-harvest.ts` (`harvestWindowBlock`) |
| Harvest moisture 16–22 %, ideal 15–16 %, safe 15 % | source-verified | `grain-handling.json` (dry_bean profile) |
| `estimateFieldHarvestMoisturePct` | source-verified | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Moisture-coupled loss | source-verified | `harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Field dry-down | source-verified | `harvest.ts#drydownMoisture` |
| Moisture discount helper | source-verified | `harvest.ts#moistureDiscountCents`; used in `#moistureSettlementPreview` (preview only) |
| Dry-bean dock per lb | source-verified | `crop-quality.ts#dryBeanDockCentsPerLb`; consumed by `market-sale-paths.ts#settledLotPriceCents` |
| Wet-holding clock at harvest | source-verified | `drying.ts#withWetHoldingClockAtHarvest`; `storage-logistics.ts#advanceWetHoldingClocks` |
| 35 °C dry-bean drying ceiling | source-verified | `drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop`, `#cropHeatDamageShare`, `#effectiveDryingAirTempC` |
| Dry-down forecast published before booking | source-verified | `harvest.ts#moistureSettlementPreview`; field explain block |
| Mature-crop rain raises moisture toward 22 % gate | source-verified | `grain-handling.json` (`field_rewet_pct_per_mm: 1.1`), `cropQualityRefusal` 22 % gate |

## Trace

- **Exposed / Reachable** — `harvest_field`, `create_harvest_work_order`; `get_field_status`.
- **Executed** — harvest completion calls `estimateHarvestMoisture` (crop-completion),
  `harvestTestWeightLbPerBu`, and creates a wet-holding clock on the lot.
- **Effective** — too early: higher moisture, drying cost/heat risk, dock; too late:
  pod shatter accrues nightly (standing shatter), rain rewet, frost gate, mud
  trafficability.
- **Observable** — field explain block and `moistureSettlementPreview` show projected
  moisture and discount.
- **Settlement** — dry-bean dock and severe-moisture refusal are applied at the sale
  choke point (`settledLotPriceCents`).

## Verdict

**Fully functional** (source-verified). No runtime probe.
