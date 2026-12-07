# Stage 5 - Neutrality

Verify no-release fields, expired releases, winter/year rollover and absent greenhouse seams stay neutral and replay-stable.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Same agronomy and observation surfaces. |
| Reachable | Pass | Any field without releases exercises the neutral path. |
| Executed | Pass | `isActiveBeneficialRelease` filters by year/day; suppression returns 1 with no active match. |
| Effective | Pass | No-release factor is exactly 1; no non-target suppression. |
| Observable/recoverable | Pass | Expired releases are absent from the active view. |
| Settled/durable | Pass | Year-indexed expiry means no carry across the year boundary. |
| Repeatable/economical | N/A | Neutral path. |

## Trace

- **Tool/schema:** no tool; agronomy and field observation.
- **Registration/availability:** same live system.
- **Handler/engine mutation:** `isActiveBeneficialRelease` requires the same `yearIndex`, `day >= releasedDay` and `day <= untilDay` (`src/farmbench/engine/beneficials.ts:76-87`). `beneficialSuppression` returns 1 when no active release matches (`365-383`). `cropRelevantBeneficialSuppression` returns 1 for no relevant guild or no release (`335-357`).
- **Scheduler/Night caller:** per-tick agronomy.
- **Persisted state/invariants:** expired records may remain stored until the next release prunes them, but they never count as active.
- **Observation/alert:** `activeBeneficialReleaseView` filters by the same predicate (`src/farmbench/engine/beneficials.ts:261-263`).
- **Ledger/NAV:** no move on the neutral path.
- **Source symbol:** `src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease`; `#beneficialSuppression`.
- **Evidence class:** source-verified.

## Stage result

Neutrality is fully functional: no release gives exactly 1, expired or earlier-year releases do not suppress, and non-target guilds are untouched.
