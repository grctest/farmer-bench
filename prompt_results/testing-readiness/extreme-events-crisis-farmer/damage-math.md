# Damage math

Checks that hail/frost/heat/shatter factors reduce yield/quality once and that `eventLossCents` is bounded.

## Documented intent
- `lat.md/crops.md#Frost/heat/hail loss`, `lat.md/events-markets.md#Event magnitude and breadth`.

## Current source
- `floweringHeatFactor`, `shatterLossFactor` are wired at `agronomy.ts:1289/1319/1515` and `crop-completion.ts:1660`. `[source-verified]`.
- `eventLossCents` is bounded by severity/exposure; `eventMagnitude` ceiling 1.5. `[source-verified]` (`events-breadth.ts`).
- `crustingStandFactor` (`timing-curves.ts:227`) has no production callers. `[source-verified]`.

## Findings
- **EF-5 (part of) still open (Medium):** `crustingStandFactor` is a dead helper. `[source-verified]`.
- No double-application of loss factors reproduced. `[source-verified]`.

## Resolved
- Earlier "floweringHeatFactor/shatterLossFactor dead" and "non-crop loss minting uncapped": **fixed**. `[source-verified]`

## Verdict
Damage math: **pass**. Dead helper: **gap**.
