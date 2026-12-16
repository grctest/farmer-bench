# Stage 6 — Crop history and rotation memory (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Bounded history | `withFieldHistory` keeps the last four seasons; `withFieldHistoryOncePerCropYear` prevents duplicates | Pass |
| Rotation math | `rotationAcceptance` never refuses but returns `penaltyFactor` (floor 0.7; 0.12·gap + 0.04/yr consecutive capped 0.15) | Pass |
| Diversity | `rotationDiversityIndex` (0 monoculture … 1 all-distinct; `undefined` on empty) | Pass |
| Reaches planting | `plantingRotationQuality` and the scheduler consume the penalty | Pass |
| Persistence | History stored in field state and merged with zone series (`zoneHistoryKey`, latest year wins) | Pass |
| Zone lag | Zone series merge can lag the field record by a season (prompt L-04) | Partial |

Trace: `src/farmbench/engine/field-history.ts`. No High finding; L-04 is a Medium data-freshness caveat.
