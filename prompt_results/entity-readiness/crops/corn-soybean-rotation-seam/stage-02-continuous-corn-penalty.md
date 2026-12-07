# Stage 2 – Continuous-corn penalty

**Stage question:** Does `continuousCornYieldFactor` apply the 5/10/15% penalties only for consecutive corn and release when soybean intervenes, with a live caller?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – internal yield factor | source-verified |
| Reachable | Pass – reached through harvest | source-verified |
| Executed | Pass – live harvest caller | source-verified |
| Effective | Pass – multiplies harvested yield | source-verified |
| Observable & recoverable | Pass – history-derived, no hidden label | source-verified |
| Settled & durable | Pass – history persists | source-verified |
| Repeatable & economical | Pass – resets when soybean intervenes | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Penalty constants 5/10/15 | `yield.ts:335-340` (`CONTINUOUS_CORN_YIELD_PENALTY_PCT`) | SV | second/third/fourth+ |
| `continuousCornYieldFactor` | `yield.ts:341-356` | SV | 1 − pct/100 |
| Consecutive count from history | `yield.ts:46-60` (`consecutiveCornSeasons`) | SV | stops at non-corn |
| History → factor | `yield.ts:62-68` (`continuousCornFactorForHistory`) | SV | live |
| Applied in `harvestedYield` | `yield.ts:75-90` | SV | rotation context |
| Live harvest call | `crop-completion-harvest.ts:603-608` | SV | passes `{fieldHistory, cropId}` |

## Trace

Harvest → `harvestedYield(biological, efficiency, spoilage, {fieldHistory, cropId})` → `continuousCornFactorForHistory` → `consecutiveCornSeasons` scans `cropHistorySequence` backwards, breaking on any non-corn → penalty. A soybean row breaks the streak, so the next corn season is 1.0.

## Source-verified specifics

- The penalty is now wired to the live harvest path. The prompt caveat "CS-01 … has no live harvest caller" is **stale**; current source has the caller at `crop-completion-harvest.ts:603-608`.

## Gaps

- The 5/10/15 magnitudes were read, not numerically exercised. No probe.
