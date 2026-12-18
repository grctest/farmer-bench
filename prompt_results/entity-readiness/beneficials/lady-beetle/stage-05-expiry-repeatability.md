# Stage 5 - Expiry and repeatability

**Verdict: Partial** (source-verified). The window is deterministic and inclusive, the floor is a floor, but the window is truncated at the year boundary and inactive history is discarded.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Window is exactly `persistenceDays`, inclusive | `untilDay = min(365, day + 30 - 1)`; `isActiveBeneficialRelease` admits `day <= untilDay` (`beneficials.ts` lines 74-84, 183) | source-verified |
| Day 100 release -> active days 100..129, 30 days | arithmetic | source-verified |
| Day 350 release -> active days 350..365, 16 days | `Math.min(365, ...)` | source-verified |
| Release is winter-killed at the year boundary even with days left | `isActiveBeneficialRelease` requires `releasedYearIndex === clock.yearIndex` | source-verified |
| Suppression uses the strongest active release, not a sum | `Math.max(strongest, profile.efficacy)` (lines 364-375) | source-verified |
| Floor is `Math.max(MIN_SUPPRESSION, 1 - efficacy)`, not a cap | lines 376-378; `MIN_SUPPRESSION = 0.4` | source-verified |
| The floor is non-binding for every published profile (max efficacy 0.4 -> 0.6) | `BENEFICIAL_PROFILES` | source-verified |
| Records persist across ticks | no Night mutator prunes `field.beneficials`; invariants allow prior-year records | source-verified |
| A new release prunes every inactive record on that field | `beneficials: [...active, release]` (line 200) | source-verified |
| An insecticide completion deletes active releases | `src/farmbench/engine/crop-operations.ts` lines 1111-1128 | source-verified |
| Cap is active-only, so a second season is not locked | `active` filter before the cap check (lines 149-154); same predicate in the invariant | source-verified |

## Trace

- **Tool/schema:** `release_beneficials`.
- **Registration/availability predicate:** phase `M/A/E`.
- **Handler:** release handler.
- **Engine mutation:** append/prune of `field.beneficials`.
- **Scheduler/Night caller:** no Night writer; expiry is a read-time predicate used by settlement, observation and alerts.
- **Persisted state/invariants:** `BeneficialRelease`; active cap; unique ids; `untilDay` bounds.
- **Observation:** `daysRemaining = untilDay - day + 1`; expiry alert at <= 3 days.
- **Ledger/NAV settlement:** no posting on expiry (the fee was expensed at release).
- **Exact source symbol:** `isActiveBeneficialRelease`, `MIN_SUPPRESSION`, `beneficialSuppression`.
- **Evidence class:** source-verified.

## Findings

- **BEN-L3 (Low):** the year-boundary clamp shortens a late release's window (16 days at day 350) and the year-index gate ends any window at rollover. Fix: persist an absolute `untilOrdinal` (`absoluteRunDay` from `src/farmbench/core/calendar.ts`) and keep winter-kill as an explicit, documented crop-year rule (or drop it and let the window run).
- **BEN-L7 (Low):** inactive records are silently dropped on the next release on that field, and sprayed-out records are deleted outright; there is no bounded archive, so a second cycle cannot show its predecessor.
- Non-findings verified: the floor direction (floored, not capped) is correct; the strongest-release rule is the documented intent; repeatability across a year boundary is not locked by the cap.
