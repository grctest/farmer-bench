# Stage 1 — Orientation

## Scope

Does the pre-sale lot readout expose moisture, grain temperature, wet-holding hours
and field DON risk before the agent commits a sale?

## What the design docs promise

- `lat.md/crops.md#Yield and harvest` — harvest grade/moisture come from
  `harvestGrade` / `drydownMoisture`; lots are created by `harvestToInventory`.
- `lat.md/crop-operations.md#Hauling and storage` — `get_storage_status` publishes
  the grain temperature behind each heating estimate (the lot's recorded
  `grainTemperatureC` when present, else the labelled provisional assumption) and
  the mycotoxin/heating readout (`grainStorageRiskReadout`).
- `lat.md/precision-agronomy.md#Pest pressure` — `donAdjustedMycotoxinRisk` composes
  field DON into the storage index; the sale/observation readers are meant to pass
  that state-derived floor.
- `lat.md/crops.md#Engine-authoritative settlement` — `spotQuoteForLot` is the single
  pre-sale quote chain used by settlement and observation.

## What the code does (source-verified)

| Surface | Exposes | Missing |
|---|---|---|
| `get_observation.sales.saleableLots` (`src/farmbench/engine/observe-views.ts`) | `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `donRiskPct`, `fusariumRejected`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `grade`, `spotQuoteCentsPerUnit`, `dockagePct` | `grainTemperatureC` (not returned) |
| `get_storage_status` (`grainStorageView` → `grainStorageRiskReadout`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout`) | `moisturePct`, `grainTemperatureC` + `grainTemperatureSource`, `wetHoldingHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `status` | `donRiskPct` (used in the index, not returned) |
| `get_inventory` | raw lot fields including `moisturePct`, `grainTemperatureC`, `wetHoldingHours`, `donRiskPct` when persisted | — |

`src/farmbench/engine/observe-views.ts:1655` and
`src/farmbench/engine/observe-views-slices.ts:779` build the sales-slice risk with
`PROVISIONAL_GRAIN_TEMPERATURE_C` (25 °C) and only `{ donRiskPct }` — no catalog
profile, no recorded bin temperature, no aeration equilibrium. The outlet gate
(`src/farmbench/engine/drying.ts#effectiveGradeForLot` →
`ownMycotoxinRiskIndexForCoStorage`) instead uses `lotBinTemperatureC(lot)` (fallback
20 °C, `src/farmbench/engine/food-safety.ts:341`) and
`mycotoxinRiskContextForLot(lot)` (catalog profile + aeration equilibrium + DON).

## Runtime evidence (runtime-probed)

`probes/probe-orientation-composition.seed1.out` (seed 1, day 300, winter wheat):

| Case | Lot state | Sales slice risk | Storage slice risk | Gate grade |
|---|---|---|---|---|
| `hotWetDon` | 22% / 30 °C / 24 h / DON 60 | 60 | 85.33 | `sample` |
| `unrecordedTempBorderline` | 19% / no temp / 48 h | 72 (suspect) | 80 (at 25 °C assumption) | `sample` (20 °C default) |
| `hotUnrecordedReadoutLag` | 18% / 40 °C / 24 h | **29, suspect=false** | 64, suspect=true | `sample` |
| `coolDry` | 12% / 15 °C / 0 h | 0 | 0 | `US No. 1` |

- **Works:** all four inputs are reachable across the two readouts; the stored
  `grainTemperatureC` is published by `get_storage_status` with its source label;
  `donRiskPct` is exposed by the sales slice and `get_inventory`.
- **Broken:** the sales readout and the storage readout disagree with each other and
  with the gate. On the 40 °C lot the sales readout says `sampleGradeSuspected: false`
  (risk 29) while the gate grades the lot `sample` (risk 64). On the unmeasured lot
  the storage readout assumes 25 °C while the gate assumes 20 °C.
- **Missing:** the sales readout does not expose `grainTemperatureC`, so an agent
  watching the sale slice cannot see the temperature driving its own index without a
  second `get_storage_status` call.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **partially exposed; readout diverges from the gate** (F-04, F-08, F-09)
