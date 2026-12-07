# Stage 08 — Harvest timing: right, too early, too late (`sunflower_flowers`)

## Stage question
Is the cut window the bloom stage derived from persisted GDD/stage and published, are stem-length/bloom-quality gates consumed at settlement and shown, is a weather forecast visible before booking, and is no grain-moisture/test-weight/combine-loss logic used for a stem lot?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `harvest_field` |
| Reachable | Pass | source-verified | bloom + window + cuts |
| Executed | Pass | source-verified | re-check at completion |
| Effective | Pass | source-verified | grade from persisted state |
| Observable & recoverable | Partial | source-verified | no stem-quality readout |
| Settled & durable | Pass | source-verified | cut ledger |
| Repeatable & economical | Pass | source-verified | regrow |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Booking gate requires flowering + window + cuts owed | `src/farmbench/tools/registry-work-order-harvest.ts:283-304`; `src/farmbench/engine/phenology.ts:335-345` | source-verified | true |
| Completion re-checks gate | `src/farmbench/engine/crop-completion.ts:1390-1400` | source-verified | true |
| Grade from persisted stand | `src/farmbench/engine/crop-quality.ts:875-884`; `flower-quality.ts:55-79` | source-verified | true |
| Stem metrics computed | `flower-quality.ts:104-128` (stem length, bloom count, vase days) | source-verified | true |
| Stem metrics published pre-booking | not found in field status | source-verified | gap (OS-OBS-01) |
| No grain moisture/test weight on the lot | `crop-completion.ts:1544-1545` (`moisturePct:null`, `testWeight:null`) | source-verified | true |
| Frost gate | `registry-work-order-harvest.ts:520-580` | source-verified | true |
| Immature/overlate is a hard block | `registry-work-order-harvest.ts:300-303` (`CROP_NOT_MATURE`); window close | source-verified | design observation |

## End-to-end trace
`harvest_field` → readiness → frost gate → activate → `applyFlowerHarvestCompletion` → overlay/grade → bunch lot → regrow/clear.

## Source-verified specifics
- The cut is bloom-gated; a stem lot carries no grain moisture or test weight.
- Late cutting inside a window still loses grade through `delayedDays` (`crop-quality.ts:881`).

## Gaps
- OS-OBS-01: no prospective stem-quality readout.
- Graded immature/overlate penalty is implemented as a block, not a quality penalty (recorded).
