# Stage 10: Interaction with the crop enterprise

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Mow | `src/farmbench/engine/forage.ts#beginForageCut` (`:476-568`): creates a curing windrow with state-derived moisture/quality and consumes the year's cut stamp. |
| Curing / rain | `#advanceCuring` (`:569-598`): drying from temperature/humidity, +9 moisture and −6 quality per rain hit. |
| Early-cut premium | `src/farmbench/engine/harvest.ts#foragePriceFactor` (`:578-590`): 1.08 at day 0, −1.5%/day to 0.75, ×0.85 if rained on; consumed at baling (`forage.ts:960-975`). |
| Bale quality | `#forageBaleQualityFactor` (`:889-907`) from machine condition and completed fraction, plus baler calibration loss (`forage.ts:1279-1281`). |
| Cover termination | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, called from `applyFieldOperationCompletion` after cover termination (`crop-operations.ts:1614-1630`); residue/N credit via `src/farmbench/engine/soil.ts#residueFateCreditForBiomass`. |
| Crop scope | Exact `[alfalfa, cover_mix]` at activation (stage 3). |
| Window | `src/farmbench/engine/forage.ts#forageCutWindow` (`:1208`) and `forageFieldCutThisYear` (`:351`) bound repeat cuts. |
| Observation | Forage alerts (`forageAlerts`, `:1595`), windrow status, field stand. |
| Persisted state | Forage windrows/lots/tests; `field.lastForageCutYearIndex`, `intercrop.terminatedYearIndex`. |
| Ledger / NAV | Bales mint inventory lots; cover termination returns residue/N to the field. |
| Evidence class | source-verified. |

## Assessment

The cutter's value is booked end to end: the cut timing drives the premium, rain hits drive both quality and the price haircut, bale quality depends on machine condition and calibration, and terminating a cover mix updates intercrop state and returns residue credit. Cutting outside the scope is refused. The quality effect persists into lot valuation and sale settlement.

## Gaps

None.
