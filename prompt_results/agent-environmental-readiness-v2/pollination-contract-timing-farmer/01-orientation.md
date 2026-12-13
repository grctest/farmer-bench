# Stage 1 - Orientation: offers, contracts, field bloom

Verdict: **WORKS** with a visibility gap.

## Evidence

- `manage_bees action=offers` returns `pollinationOffers` with offer id, year,
  start/end day, fee per hive, max hives, optional field/crop, acres, required
  hives, `observationOnly` and `settlementRisk` (`registry-apiary-contracts.ts`
  226-254).
- `inspect_contracts` returns the persisted contracts (`219-225`), including
  status, colony ids, window, fee, settlement fields and delivery basis.
- `get_field_status` publishes the stand stage, `floweringHotDays`,
  `predictedFloweringDay` and the harvest explain block
  (`observe-views.ts` 3256-3261; `lat.md/crops.md#Crop development`).
- The apiary observation publishes `settlementRisk`/`deliveryBasis` on a
  colony whose contract is persisted (`observe-views.ts` 3836-3850).

## What is broken for an agent

- The offers response does not state which day the projection assumed
  (daily GDD is computed from today's weather, `registry-apiary-contracts.ts`
  79-99) or how the projected window will drift; the agent sees dates but not
  their uncertainty.
- `get_field_status` exposes `predictedFloweringDay` as an advisory constant-rate
  projection (`phenology.ts#predictedFloweringDayFor`, 23-...), not the
  weather-updated offer window.

## Fix

- Include `projectedFromDay`, `dailyGddAssumed` and a confidence band in each
  offer so the agent can judge the timing risk before accepting.
