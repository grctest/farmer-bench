# Gate 1 — Triggerable and reachable (`oats`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field`, harvest, spray, store, sell |
| Registration / availability | Stand gates `registry-work-order-planting.ts:757-796`; seed-unit check `:882-905` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760`); `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Stand (GDD 1100, base 4.4), lot, straw lot |
| Scheduler/Night caller | Agronomy tick; storage Night |
| Persisted state / invariants | `cropStand`, `fieldHistory`, lots |
| Observation / alert | Frost/boot/drought/wet-harvest alerts (partial) |
| Recovery action | Replant (`registry-work-order-planting.ts:771-795`) |
| Buyer / disposal gate | `settledLotPriceCents` → ticket |
| Ledger / NAV settlement | `computeNav` |
| Source symbol | `CALIBRATED_PLANTING_WINDOWS.spring_grain` via `calibratedPlantingCropForCrop` (`timing-curves.ts:369-374`, `:424`) |
| Evidence class | source-verified |

## Assessment

Planting and harvest are reachable. The bu/ac seed path is reachable on plant and replant, but only for whole-bushel totals: `seedUnits` must be a safe integer (`registry-work-order-planting.ts:888-905`), and `seedRate.quantity * field.acres = 2.5 × acres` is fractional for odd acres unless the caller passes an explicit rounded `seedUnits`.
