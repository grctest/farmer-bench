# Stage 9 — Enterprise interaction — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: calibration failures post to crop_protection and publish drift notice | `engine/machinery-system.ts:1011-1062` |
| source-verified: buildObservation discloses sprayer state | `engine/observe.ts#buildObservation`; `engine/observe-views.ts` |
| source-verified: contractor fallback | `engine/scheduler/index.ts:1198-1201`; `profit-opportunities.ts:311` |

## Trace

The sprayer is the capacity behind crop protection: calibration failures post `crop_protection` waste and a drift notice, and `buildObservation`/work-order binding make that state visible. `hire_contractor` is a genuine fallback when the unit or applicator is unavailable, and a blocked spray pass fails safe rather than applying chemical for free. Evidence class: **source-verified**; no dispatcher probe.
