# Mycotoxin and safe moisture

Checks that unsafe moisture reaches a real `sample` grade gate and a price haircut, not just a notice.

## Documented intent
- `lat.md/crops.md#Crop quality and rotation memory`: moisture/grade bands follow the lot.

## Current source
- `mycotoxinRiskIndex` and `effectiveGradeForLot` are wired into the grain-sale path. `[source-verified]` (`engine/drying.ts`, `tools/registry/markets.ts:742,853`).
- Unsafe-moisture lots are graded `sample` and caller prices are overridden by the graded quote. `[source-verified]`.

## Finding
None reproduced. The gate is authoritative, not advisory. `[source-verified]`.

## Verdict
**Pass.**
