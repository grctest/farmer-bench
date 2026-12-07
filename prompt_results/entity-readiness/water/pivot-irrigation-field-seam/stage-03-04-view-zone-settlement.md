# Stages 3-4: view versus writer, zone settlement

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 3 - View versus writer

`fieldWaterBudgetView` (`engine/water-rights.ts:2026`) returns a plain
`FieldWaterBudgetView` (`:1971`) - rights/used/remaining ML, well LPM, last irrigation,
window advice, winterisation status, priority advisory. It performs no assignment to
state: it builds and returns a new object only. It is a live read-only row on
`get_field_status` (`tools/registry/observability.ts:597`).

`applyIrrigateCompletion` (`engine/water-rights.ts:1594`) is the only writer of field
soil water and rights usage in the irrigation path:
- it is called from `crop-completion.ts:1695` on work-order completion;
- it sets `soil.waterMm` (`water-rights.ts:1851`), increments `right.usedMl` (`:1792-1796`),
  appends an `IrrigationEventState` (`:1797-1815`), and posts the energy ledger entry
  (`:1930-1946`).

No other symbol writes `right.usedMl` or `field.soil.waterMm` in this path (grep of the
water engine). Verified: the view only reports; only the completion writer mutates.

## Stage 4 - Zone settlement

`settleVariableIrrigation` (`engine/variable-irrigation.ts:100`) applies per-zone factors
(0.5-1.5, `variableIrrigationZoneFactors` `:55-71`) to `appliedMm`; the effective field mm
is the acreage-weighted mean of zone effective mm (`water-rights.ts:1751-1760`). It is
called once per completion (`water-rights.ts:1749`) and persisted via
`withIrrigationSettlement` (`:1834`) and per-zone `soilWaterMm` (`:1836-1846`).

The right's litres are consumed from the **pumped** `appliedMm`, not the effective mm:
`volumeMl = irrigationVolumeLitres(appliedMm, order.acres)/1e6` (`:1770-1771`) and
`usedMl += volumeMl` (`:1794`). Energy is priced from state:
`irrigationEnergyCostCents({ mm: appliedMm, acres, well, electricityCentsPerKwh: tariff })`
where `tariff = right.energyCostCentsPerKwh ?? source-type fallback` (`:1779-1791`).
`appliedMm` is clamped to `min(effectData.mm, remainingRightMm, remainingCapacityMm)`
(`:1680-1683`). Factors outside 0.5-1.5 are refused by `setVariableIrrigation`
(`variable-irrigation.ts:150-158`) and by `resolveWaterCallerInput`
(`WATER_CALLER_INPUT_HANDLING`, `water-rights.ts:1452`).

Verified: settlement is once, bounded by the documented cap, consumes right litres, and
prices energy from persisted state rather than a caller price.

## Stage verdicts
- Stage 3: fully functional.
- Stage 4: fully functional.
