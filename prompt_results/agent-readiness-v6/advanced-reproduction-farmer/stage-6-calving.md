# Stage 6 — Calving

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do assisted conceptions enter the same gestation/birth path exactly once, with live births, colostrum reserves and herd value?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`, `#advanceHerdGestation` (line 240), `#advanceGestation` (line 69), `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` (line 441) |
| Path | a successful sync/ET sets `breeding.status = 'bred'` exactly as natural breeding does, so calving is the shared gestation path
| Calving | Night tick advances gestation; birth resets colostrum for the year and adds newborns
| Persisted state | breeding, gestation, colostrum, head/value
| Ledger/NAV | live births add head/value; losses write off
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled **partial** (colostrum has no cash/lot trace); Repeatable pass.

## Gap
The ET forecast due-day clamp (AR-5) misdates late-year transfers, and transfer eligibility skips readiness (AR-3), so the number of conceptions entering calving can exceed what a condition-checked herd should produce.
