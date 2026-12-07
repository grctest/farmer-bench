# Stage 04 — Settings, depth and calibration

**Stage question:** Do validated working depth and shank spacing actually relieve deep compaction and improve rooting, and is there a live calibration seam?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Deep depth 5-60 cm, spacing 15-120 validated | `engine/state/foundation-seams.ts:155-164`; `tools/registry-work-orders.ts:820-847` | source-verified | true |
| Out-of-bounds -> `INVALID_TILL_SETTINGS` | `tools/registry-work-orders.ts:835-847` | source-verified | true |
| Deep reach and spacing drive relief | `engine/crop-operations.ts:1795-1838` | source-verified | true |
| `deepCompaction` reduced, `rootingDepthCm` raised | `engine/crop-operations.ts:1828-1838` | source-verified | true |
| Deep compaction/rooting feed yield | `engine/soil-grading.ts:548-551`; `engine/scoring.ts:404-415` | source-verified | true |
| Deep draft fuel uplift capped 15% | `engine/machinery-system.ts:960-985` | source-verified | true |
| No subsoiler-specific calibration kind | `engine/calibration.ts:47-52` | source-verified | gap |

## Trace

`start_work_order(till, deepDepthCm, shankSpacingCm)` -> bounds check -> `deep_till` effect -> `applyFieldOperationCompletion` deep branch -> `deepCompaction`, `rootingDepthCm` persisted -> `soilGradingQualityFactor` at harvest/scoring -> yield and NAV.

## Specifics and gaps

- **SS-01:** a plain `till` order (`depthCm`/`passes`) creates a `till_soil` effect and never enters the deep branch; only the separate deep argument names trigger `deep_till`. An agent that does not know those alias names gets shallow relief only.
- The shared `cultivator_depth` gauge is the only calibration seam; there is no subsoiler/shank calibration.
