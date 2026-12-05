# 109 — Verification

Method: read/grep/`lat_locate` only. No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers run (operator HARD constraint). Runtime **not re-probed**; all claims source-verified or source-derived arithmetic.

## Symbols grep-verified in `src/` (existence + callers)

- `advanceCompetitorArenaState`, `competitorOpeningEconomics`, `competitorBookedUnits`, `createCompetitorSystem`, `competitorArenaSummary` — `engine/competitor-arena.ts`; callers: `facade.ts`, `dispatcher.ts:475`, `observe-views.ts:1424,3972`, `foundation.ts:865`, `advanced-systems.ts:2446`.
- `createCompetitorArenaState` — caller `engine/facade.ts:200` (only non-public caller; plus public re-exports).
- `shareArenaCapacity` — callers: `validity/competitors.ts` (re-export) and `advanced-systems.ts:2441` only. **No caller in hire/contractor booking.**
- `clearSharedMarket`, `relativeNavRanking` — callers: `advanced-systems.ts:2463,2469` + validity re-exports. No sale-pricing caller.
- `relativeNavEvidence` — definition only, zero callers.
- `DAILY_RETURN_BPS` — exactly one definition (`competitor-arena.ts:41`); runner/validity re-export it.
- `competitorQueueBuForDay` — `logistics.ts:287`, callers `:477,568,683,1309,1319`.
- `contractorAdjustedRemainingPct` callers enumerated; none passes NPC capacity.

## Not run / not claimed

`bun test`, check chain, live dispatcher probe, provider calls — none run, none claimed. Proposed regressions in findings are **proposals**, not executed results. Committed-artifact evidence was not relied on for any verdict above.
