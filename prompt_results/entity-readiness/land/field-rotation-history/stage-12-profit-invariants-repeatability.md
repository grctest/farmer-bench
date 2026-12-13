# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day rotation be reconciled through the continuous-corn penalty, legume credit and diversity, and repeated to prove the four-season memory persists and drops the oldest entry?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Not verifiable | - |
| Effective | Not verifiable | - |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Continuous corn: refined 0.94 x zoned 0.96 for a second season (≈0.902) | `crop-quality.ts#refinedRotationQualityFactor` (650-656); `field-history.ts#rotationAcceptance` (185-204) | source-verified arithmetic | **FH-01** |
| Legume predecessor: +2% quality and banked N | `#legumePredecessorQualityCredit` (75-88); `crop-completion-harvest.ts` (617-640) | source-verified | confirmed |
| Fifth season drops the oldest entry | `#withFieldHistory` (48); `#withFieldZoneHistories` (638-643) | source-verified | confirmed |
| Invariants survive the year boundary | `invariants-extra.ts` (2150-2200) | source-verified | confirmed |
| Profit is not established: no run was executed | - | - | not verified |

## Trace

Intended: seed 1, `realism_v1`, one field, corn-corn-soy-corn-corn seasons, compare each stand's quality and harvested lot against the previous, then repeat to confirm the memory. Source shows the formulas and bounds; no runtime evidence was produced.

## Gaps

- Runtime **not re-probed**. Technical support is source-established for persistence and penalties; economics are unproven.
