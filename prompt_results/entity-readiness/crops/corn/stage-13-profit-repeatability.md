# Stage 13 - Profit, invariants and repeatability

Verdict: **not verifiable**. Evidence class: source-verified design; no runtime probe.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | shared machinery covers every cost line |
| Reachable | pass | no structural blocker found |
| Executed | pass | design paths exist |
| Effective | pass | each cost/revenue leg settles somewhere |
| Observable | pass | NAV breakdown and reports |
| Settled | pass | ledger is the sole money authority |
| Repeatable | not verified | no fixed-seed 365-day corn run was executed here |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Dual-basis NAV with bankruptcy gate | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Both bases always carried | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationBreakdown` | source-verified |
| Reference year is unprofitable on all three seeds | `docs/reference/scripted-year-baseline.json` | committed-artifact |
| Rotation memory bounded to four seasons | `src/farmbench/engine/field-history.ts#rotationAcceptance` | source-verified |
| Guard paths fail safely | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |

## Findings

- CR-05 (Medium): economic viability for corn is not established. The
  committed reference year is unprofitable on every seed and is not a corn-only
  run. Fix: add a fixed-seed corn-only profitability lane to the reference
  harness. Positive regression: a corn-only careful arm clears its input cost.
  Negative: a neglect arm does not.
