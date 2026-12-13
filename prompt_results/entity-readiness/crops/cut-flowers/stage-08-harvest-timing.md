# Stage 8 — Harvest timing: right, too early, too late

**Stage question:** Is each cut window derived from persisted state, are stem/bloom quality gates consumed at settlement, and does a cut trigger regrowth rather than terminate the stand?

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
| Window gate reads persisted cut plan | `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady` | source-verified | confirmed |
| Year rollover resets the counter | `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` | source-verified | confirmed |
| Completion re-checks window, stage, cycle | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | source-verified | confirmed |
| Early cut blocked by stage gate | `flowerHarvestReady` (`stage === 'flowering'`) | source-verified | confirmed |
| Delayed cut is priced | `harvestDelayDays` → `evaluateFlowerQuality({ delayedDays })` | source-verified | confirmed |
| Stem-length / bloom-quality gates at settlement | `evaluateFlowerQuality` uses cumulative quality, hail, frost, water stress, delay; no explicit stem-length term | source-verified | **partial** |
| Weather/cure forecast visible before booking | `get_weather`/forecast tool exists; no flower-specific cut forecast | source-verified | **partial** |
| Cut does not terminate the stand (cuts 1-3) | `applyFlowerHarvestCompletion` non-final branch | source-verified | confirmed |
| Fourth cut clears the stand | final branch | source-verified | confirmed |
| Late cut after window is refused | `flowerCutWindowAllows` | source-verified | confirmed |

## Trace

Persisted `flowerCutting` (windows, cuts) + stand stage + day → readiness → booking → completion → grade from `evaluateFlowerQuality` → reset or clear. Too-early is a hard block; too-late (within a later window, delayed within the window) is priced by `delayedDays`; past the last window, no cut is possible.

## Gaps

- No explicit stem-length or bloom-openness readout at settlement; the grade proxy is cumulative quality and delay (Medium aspect of the stage).
- No flower-specific cut forecast; the generic forecast is the only weather read (Low).
- No runtime probe.
