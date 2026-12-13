# Gate 4 — Propagating

**Verdict: Met for the documented follower effects.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Cover termination writes field history; the follower is planted with `plant_crop` |
| Handler/caller chain | `applyCoverTermination` → `withFieldHistoryOncePerCropYear` (`src/farmbench/engine/crop-operations.ts`) → follower stand quality via `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`) |
| Engine mutation | Follower gets `× 1.02` quality when the previous crop is `cover_mix` (`rotationQualityCreditEligibleSuccessor` + legume predecessor set in `crop-quality.ts`), and `rotationWeedPressure` subtracts 0.05 from weed pressure (`legumeBefore` includes `cover_mix`) |
| Spread path | Field history is field-local; soil N is field-local. Shared labour/equipment is reached through the terminate work order's machinery/operator charge in the scheduler, not through the intercrop path (which books no labour) |
| Persistence | History is a bounded four-season store (`src/farmbench/engine/field-history.ts`); the +2%/−0.05 effects apply only while the cover row is the last season |
| Exact source symbol | `rotationQualityCreditEligibleSuccessor`, `rotationWeedPressure`, `withFieldHistoryOncePerCropYear` |
| Evidence class | source-verified |

## Assessment

- Follower propagation is real for the whole-field path because `applyCoverTermination` writes the history row.
- The intercrop path (`terminateIntercrop`) writes **no** field history, so interseeded covers do not deliver the +2% quality or −0.05 weed-pressure follower effects; only the flat N credit reaches the follower.
