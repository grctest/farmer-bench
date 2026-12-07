# Stage 6 - Standing

`customWorkStandingHit` and `ancillaryDominanceGuard`: do they change buyer/community standing in
live state?

## Gate verdict

**Partially functional.** `customWorkStandingHit` changes counterparty reputation only (not
neighbour standing). `ancillaryDominanceGuard` is notice-only.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Standing helper | 0 if on time; 30 if failed; else min(25, daysLate*5) | `src/farmbench/engine/ancillary-income.ts:169-179` | source-verified |
| Caller | only when `daysLate > 0 || !completed` | `src/farmbench/tools/registry/finance.ts:2787-2789` | source-verified |
| Mutation | `adjustReputation(clientId, -hit, reason)` | `finance.ts:2790-2795`; `src/farmbench/engine/reputation.ts:205-253` | source-verified |
| Missed mutation | neighbour `standing` untouched | `src/farmbench/engine/community.ts:570-593` | source-verified |
| Canonical path | `postCustomWorkStanding` writes both stores | `src/farmbench/engine/community.ts:607-623` | source-verified |
| Dominance guard | `gross >= phaseCap || season >= seasonCap` | `src/farmbench/engine/ancillary-income.ts:187-197` | source-verified |
| Dominance use | notice + `dominanceBlocked` report only | `src/farmbench/tools/registry/finance.ts:2582-2583`, `:2758-2775` | source-verified |

## What works

- Counterparty reputation moves and feeds price/terms multipliers
  (`reputation.ts:189-199`).

## What is broken

- Community neighbour standing is not changed on the record path (F57-04).
- The dominance guard does not block anything; the cap does (F57-09).

## Fix

Call `applyCustomWorkStandingHit` instead of `adjustReputation`, and treat the dominance guard as
an explicit notice-only signal (or use it to reject).
