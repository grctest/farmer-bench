# Verification ledger — Milltown Food Bank

Seed `b041-reaudit`, ruleset `standard` (shipped catalog), opening `buildStartingState(catalog)` day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `neighbour-foodbank` is a unique catalog entity, kind `food_bank`, 3.1 km south, standing 50 | source-verified | `catalog/data/community/neighbours.json` |
| `donate` is provider-visible and kind-gated | source-verified | `tools/registry/community.ts#communityToolEntries`, `:173-183` |
| Product donation safety/replay/capacity gates are live | source-verified | `community.ts:1251-1280`, `:198-207`, `food-safety.ts#lotConsumptionBlock` |
| Cash donation bypasses intake capacity | source-verified | `community.ts:1338-1366` passes `unitsConsumed: 0` |
| Donation posts no cash/receivable; NAV neutralizes donated points | source-verified | `community.ts#commitDonation`, `scoring.ts:399-422` |
| `trade_with_neighbour` has no kind gate | source-verified | `community.ts:720-760` resolves any neighbour by id |
| `actingAs` defaults to owner | source-verified | `community.ts:184-191` |
| `get_community` discloses no priced/donated split and claims no NAV effect | source-verified | `community.ts:362`, `engine/community.ts#communityReport:382-428` |
| A fixed-seed 365-day donation run succeeds | not re-probed | no operator authorization for dispatcher probe |
| Prior reports' five findings still reproduce | source-verified | re-derived by direct reads; no stale finding dropped |
| Prior CHANGELOG / agent-readiness notes | committed-artifact / historical | dated leads only; not proof of current behavior |

Every stage evidence matrix in this folder uses the labels **source-verified**, **committed-artifact**, **runtime-probed** (none here) and **historical** (prior stale report, lead only). No file outside this output folder was modified.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/community.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/negotiation.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/tools/registry/community.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 4 prior finding(s) resolved, 1 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
