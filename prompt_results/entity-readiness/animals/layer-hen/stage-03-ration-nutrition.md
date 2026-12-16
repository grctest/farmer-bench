# Stage 3 - Ration and nutrition: good and bad

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `feed`/`water` actions on `manage_livestock` (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`) | source-verified | pass |
| Reachable | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS.layer` requires `layer-ration` with `cattle-grain` as substitute | source-verified | pass |
| Executed | `src/farmbench/engine/livestock-ration.ts#evaluateRation` scores completeness against the table; `rationSwitchPenalty` prices transitions | source-verified | pass |
| Effective | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` combines feed and drinkable water before `src/farmbench/engine/livestock.ts#updateLivestock` scales output | source-verified | pass |
| Observable | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` alerts on low feed quality and under-one-day cover | source-verified | pass |
| Settled | Feed reserve value is booked at `NOMINAL_FEED_VALUE_CENTS_PER_KG` (30c/kg) | source-verified | pass |
| Repeatable | One ration path per tick; no double debit of stored feed | not re-probed | unproven |

**Trace.** `buy_input`/`store_grain` -> feed reserve -> `advanceHerdForTick` -> `herdSufficiency` -> production multiplier -> egg accrual. Water need is 0.25 L/head/day from the catalog row, and `waterAvailabilityForHerd` discounts frozen/poor water.

**Verdict.** Partial: the ration table, substitute handling and sufficiency path are live; the exact egg-output delta for a grain-only ration was not re-probed.
