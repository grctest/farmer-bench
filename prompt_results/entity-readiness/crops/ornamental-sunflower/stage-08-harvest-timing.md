# Stage 8 — Harvest timing: right, too early, too late

**Stage question:** Is the cut window derived from persisted state, are stem/bloom quality gates consumed at settlement, and does a cut regrow rather than terminate?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Window + stage + cycle gate | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows` | source-verified | confirmed |
| Persisted cut cycle | `#FlowerCuttingState`; `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` | source-verified | confirmed |
| Early cut blocked | `stage === 'flowering'` requirement | source-verified | confirmed |
| Late/delayed cut priced | `harvestDelayDays` → `evaluateFlowerQuality({ delayedDays })` | source-verified | confirmed |
| Stem-length gate at settlement | no explicit stem-length term in `evaluateFlowerQuality` | source-verified | **partial** |
| Weather forecast before booking | generic forecast tools; no flower-specific cut forecast | source-verified | **partial** |
| Cut 1-2 regrow, cut 3 clears | `applyFlowerHarvestCompletion` final-cut branch (`expectedCutsPerYear` 3) | source-verified | confirmed |
| No grain moisture/test weight | overlay returns null; unit bunch | source-verified | confirmed |

## Trace

Persisted cut plan + stage + day → gate → booking → completion → grade → reset/clear. Too early is blocked; delayed within a window is priced; after the last window no cut is possible.
