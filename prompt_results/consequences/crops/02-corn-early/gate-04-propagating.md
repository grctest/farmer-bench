# Gate 4 - Propagating

Failure must reach neighbouring corn, shared capacity, bins, buyers and liabilities
through real callers.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Spray, fertilize, harvest, storage, sale |
| Registration/availability predicate | Shared machines/crew/bins |
| Handler | `advanceWeedSeedbank`, `rotationPathogenPressure`, `refinedRotationQualityFactor`, `binMixingSpoilageShare`, `continuousCornFactorForHistory` |
| Engine mutation | Seedbank and history persist; pest pressure spreads; bin mixing shares spoilage; continuous-corn counts the hybrid as corn |
| Scheduler/Night caller | Agronomy and storage Night passes |
| Persisted state | `weedSeedbank`, carryover, history, bin lots |
| Observation/alert | Weed/resistance/carryover/bin alerts |
| Recovery action | Rotation, mechanical control, bin cleaning, aeration |
| Buyer/disposal gate | Grade gates |
| Ledger/NAV settlement | Lot/soil value |
| Exact source symbol | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` (:1685-1712), `#refinedRotationQualityFactor` (:640-675); `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Evidence class | source-verified |

## Assessment

**Partial.** The continuous-corn ceiling and shared bin/machine effects propagate. But the rotation-quality path does **not** alias the hybrid: `ROTATION_PATHOGEN_HOST_GROUPS` has no corn entry, so `rotationPathogenPressure` counts only exact-id rows (`crop-quality.ts` :1693-1697), and `refinedRotationQualityFactor`'s consecutive-crop penalty requires `last === cropId` (:647-655). Alternating `corn` and `corn_early` therefore dodges the rotation-quality consecutive penalty that a same-id repeat would incur (CE-N2).
