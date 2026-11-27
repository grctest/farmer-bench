# Stage 5 — Nightly decay and grade/spoilage


**Verdict: Pass for the flower-lot mechanic; not attributable to a cooler asset.**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Nightly decay has a live caller | source-verified | agronomy.ts:1599 -> crop-quality.ts:1014-1040 -> flower-quality.ts:134-179 |
| Decay uses persisted temperature/RH and nights held | source-verified | flower-quality.ts:141-151, storage-state.ts:245-247 |
| Grade monotonically downgrades | source-verified | flower-quality.ts:157-178 (`GRADE_ORDER`) |
| Decay is persisted on the lot | source-verified | crop-quality.ts:1040 |

## Trace

`advanceStoredCropQuality` branches ornamental bunches to `advanceFlowerQuality` (crop-quality.ts:1014-1040), called on the Night agronomy pass (agronomy.ts:1599). Temperature penalty `(temp-4)*0.18` capped [0,3] and humidity penalty `(80-rh)*0.03` capped [0,2] multiply the daily vase-life/turgor/damage loss (flower-quality.ts:141-155), downgrading florist_a/b/c/cull at the published thresholds (:157-171). A persisted `lastFlowerDecayOrdinal` prevents double decay. This is a genuine nightly decay loop, but it applies per lot wherever the lot sits — it is not caused by a cooler (**F-C5**). No failed-power spoilage applies to a cooler because no cooler asset exists.
