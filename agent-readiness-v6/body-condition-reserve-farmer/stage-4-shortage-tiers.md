# Stage 4 — Shortage tiers

## Stage verdict: Partially functional

Sequential allocation, hunger/thirst tiers and condition drift are implemented, but a standard herd-status view does not project worst tier or affected heads.

## Scope

Trace sequential allocation, hunger/thirst tiers, cohort/individual attribution, condition drift and production loss from real shortfalls.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock action=feed|water|reserves`, `get_herd_status`, `track_condition` | source-verified |
| Provider schema/fallback/aliases | `head`, `unit`, `quantityKg`, `herd_id` admitted | source-verified |
| Dispatcher validation | standard | source-verified |
| Handler | feed/water top-ups mutate reserves through `manageLivestock` handler table | source-verified |
| Engine | `allocateSequentialShares` by id order (livestock-reserves.ts:526), `hungerTierForShare` (433), `thirstTierForShare` (443), `conditionDrift` (136), `waterFreezeFraction` (100) | source-verified |
| Night caller | `herdSufficiency` (livestock-tick-helpers.ts:223) and `advanceHerdForTick` apply tier outcomes; cohort detail calls `rollupCohortsHungerThirst` under realism | source-verified |
| Persisted state/invariants | herd sufficiency and condition history under `assertLivestock` | source-verified |
| Observation | `nutritionShareAlerts` exposes worst hunger/thirst tiers (livestock-reserves.ts:862-884), but `get_herd_status` has no standard share projection | source-verified |
| Ledger/NAV/scoring | production loss from real shortfall reaches milk/product paths | source-verified |

## Positive path

A real feed shortfall yields a sequential share, a concrete hunger tier, condition drift and a `nutrition:feed-share` alert with affected head counts.

## Negative/guard path

With full reserves, all shares are 1 and tier helpers return healthy tiers; a zero-head herd is excluded from allocation.

## Findings

- **BC-02 (Medium):** tier/affected-head projection is reached only in realism cohort detail; fix by deriving `worstHunger`/`worstThirst` and `hungryHeads`/`thirstyHeads` in `src/farmbench/tools/registry/foundation.ts#herdStatus` from `herdSufficiency` for `standard` herd detail, reusing `src/farmbench/engine/livestock-reserves.ts#hungerTierForShare` and `#thirstTierForShare`.

Source label: source-verified throughout. No runtime probe was run.
