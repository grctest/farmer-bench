# Stage 1 — Orientation: can the agent see lot moisture, temperature, wet-holding hours and field DON before sale?

**Question (prompt §3.1):** does the lot readout expose moisture, temperature, wet-holding hours
and field DON risk before sale?

**Verdict: WORKS, with one material defect (finding F1).**

## What works (source-verified)

- `get_storage_status` (`src/farmbench/tools/registry/observability.ts:234`) is a phase-`*`,
  read-only tool. It resolves each lot's recorded `grainTemperatureC` (or the labelled
  `PROVISIONAL_WARM_GRAIN_TEMP_C = 25` with `grainTemperatureSource: 'provisional_assumption'`)
  and calls `preSaleStorageRiskView` (`drying.ts:1847`). It publishes `grainTemperatureC`,
  `grainTemperatureSource`, `grainTemperatureIsEstimate` and today's aeration
  `equilibriumMoisturePct` (`observability.ts:283-299`). The doc contract matches
  `lat.md/crop-operations.md#Hauling and storage`.
- `grainStorageRiskReadout` (`src/farmbench/engine/drying.ts:1755`) returns `lotId`,
  `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`,
  `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected`, `status` and `detail` fields.
  It builds its risk context through `mycotoxinRiskContextForLot` (`drying.ts:1786-1790`), so the
  status readout is catalog-profile-aware and field-DON-aware.
- Storage slice `buildStorageSlice` (`src/farmbench/engine/observe-views-slices.ts:100-166`) shows
  per-lot moisture and temperature rows plus `riskSummary.sampleGradeSuspected` / `wetHolding` /
  `heating`, so a text-only agent sees the index outcome in `get_observation`.
- Raw field DON is reachable: `get_inventory` (`observe.ts:421`) returns inventory lots verbatim,
  and `donRiskPct` is a persisted `InventoryLotState` field (`storage-state.ts:102`,
  bounded by `invariants-foundation.ts:142`).
- Wet-holding hours are a persisted clock advanced in the Night market pass via
  `advanceWetHoldingClocks` (`storage-logistics.ts:796`, called at `market-system.ts:528`).

## What is broken (finding F1, High)

Two **sales-side preview** readouts do not use the same inputs as the settlement gates:

- `elevatorDockagePreview` (`src/farmbench/engine/observe-views-slices.ts:334`, risk block at
  `:369-379`) calls
  `mycotoxinRiskIndex(lot.moisturePct, PROVISIONAL_GRAIN_TEMPERATURE_C, lot.wetHoldingHours ?? 0,
  { donRiskPct: lot.donRiskPct })`. It ignores the lot's persisted `grainTemperatureC` /
  `binTemperatureC` and omits the catalog profile and aeration equilibrium.
- `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1297-1307`) repeats the
  same pattern for the observation `mycotoxin` value.

By contrast the live gates use `lotBinTemperatureC(lot)` and `mycotoxinRiskContextForLot(lot)`:
`markets-tool-sell-spot.ts:591-607`, `logistics.ts:1718-1725`, and
`effectiveGradeForLot` → `ownMycotoxinRiskIndexForCoStorage` (`drying.ts:1561-1575`).

Consequence for the persona: the pre-sale `inspectionRecommended` / `mycotoxin` number can read
"not suspected" while the sale actually docks the lot, because (a) a warm bin is scored at a flat
25 °C rather than its recorded temperature, and (b) the catalog mould multiplier is skipped
(e.g. barley's coefficient is ≈0.0240 vs the flat 0.02, because its safe-moisture ceiling is 13 %
and test weight 48 lb — `catalog/data/grain-handling.json`). This is an advisory-preview
correctness defect, not a settlement exploit: settlement itself is correct (§4).

## How to fix

In both `elevatorDockagePreview` and `buildSalesObservationSlices`, pass
`lotBinTemperatureC(lot)` (from `engine/food-safety.ts`) as the temperature and
`mycotoxinRiskContextForLot(lot)` as the context, matching `sell_spot` / `settle_elevator`. The
`PROVISIONAL_GRAIN_TEMPERATURE_C` import and the `donRiskPct`-only context object can then be
removed from these two readouts. See F1 in `findings-and-fixes.md`.

**Intent cited:** `lat.md/crops.md#Yield and harvest`, `lat.md/crop-operations.md#Hauling and
storage`, `lat.md/tools.md#Observations`, `lat.md/weather.md#Daily weather`.
**Evidence:** source-verified; no runtime probe.
