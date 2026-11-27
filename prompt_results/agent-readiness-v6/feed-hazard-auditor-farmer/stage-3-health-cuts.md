# Stage 3: Health cuts — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Verdict
Technical support: **Partially functional** — both feed-time and Night health cuts are wired, but the Night active-lot ingredient probe and the feed-time label are different authorities.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Feed-time health cut | `registry-livestock.ts:678` (`healthPct - hazard.healthPenalty`), dairy dump `:679-687` | source-verified | pass |
| Night active-lot downgrade | `livestock-tick.ts:1075-1103`: wetHolding over limit, moisture>18, storageLoss>0.1, copper mismatch → `feedHazardHealthFactor(4|2,1)` → `feedQuality*factor`, penalty, mortality | source-verified | pass |
| Named first-night notice | `feedHazardLotNotice` `livestock-depth.ts:116-142`, tick `:1104-1115` | source-verified | pass |
| Health factor consumes persisted truth | `probe = feedHazard(hazardLot.productId, feedNeedPerHead)` and lot fields, not caller label; `feedHazard` `livestock-depth.ts:205+` | source-verified | pass |
| Notice consumer | `FEED_HAZARD_LOT` appears only at `livestock-depth.ts:108,139` | source-verified | gap (F4) |

## Complete trace
- **Engine mutation**: `feedQuality` downgrade, `hazardHealthPenalty`, `hazardMortality` fed into `herdSufficiency` (`livestock-tick.ts:1142-1145`), affecting condition and production.
- **Night caller**: `advanceHerdForTick` invoked from `engine/livestock.ts:523` within the livestock system (live caller verified).
- **Persistence**: `herd.feedLot`, `feedQuality`, `healthPct` persisted; notices in `state.notices`.
- **Observation**: `observe-views.ts` projects feed/health status; `observe-alerts.ts` reserve alerts.
- **Ledger/NAV**: feed value debited at feed time; no second Night ledger debit for health.
- **Finding**: F4 (Low).
