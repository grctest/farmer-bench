# Stage 3 - Health cuts

Goal: feed-time hazard penalties and the Night active-lot downgrade reach herd health, dairy product dumps and named notices through persisted `feedLot`/`feedQuality` state. Source-only: no runtime probe, no fixed seed; runtime behaviour is **not re-probed**.

## Trace

| Element | Exact source | Source-verified detail |
| --- | --- | --- |
| Feed-time health cut | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (~line 1014) | `healthPct: max(0, health - hazard.healthPenalty)`; copper-poisoned feeds use `healthPenalty = 0` because `applyCopperPoisoning` already books its own health hit and head loss. |
| Feed-time dairy dump | same handler (~lines 1022-1040) | On `MYCOTOXIN_RISK` for `dairy_cow`, `productUnits` is set to 0 and `productUnitsByProductId` cleared. No notice or ledger entry accompanies the dump. |
| Persisted seam | `HerdState.feedLot` / `feedQuality` written in the same handler | `feedQuality.qualityScore` from the hazard-discounted reserve value; `feedQuality.sourceId = lot.id`. |
| Night active-lot read | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (lines ~1408-1465) | Finds the active lot by `feedLot.feedLotId ?? feedQuality.sourceId`; flags `probe.hazardous`, wet-holding breach, damp (>18% moisture), spoilage (`storageLossPct > 0.1`) or copper mismatch; scales `feedQuality` by `feedHazardHealthFactor(...)`, adds `hazardHealthPenalty`, `hazardMortality`. |
| Night health application | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (lines 281-304) | `nextHealthPct = health - deficiency*1.5 - hazardHealthPenalty`; `conditionOffset` also folds `hazardHealthPenalty`; `feedQuality` scales usable reserve so a zero factor starves the herd. |
| Night mortality | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (line 440) | `hazardMortality` enters `extraMortalityRate` only on `night`. |
| Named notice | `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice` (line 116), called at `livestock-tick.ts:1458` | `FEED_HAZARD_LOT`, id `NOTICE-FEEDHAZARD-<herd>-<year>-<day>`, only at Night and only when `feedHazardTrigger` reports triggered. |

## Evidence matrix

| Gate | Verdict | Evidence class | Exact symbol | Note |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | `livestock/registry-livestock.ts#feedLivestock` | Reachable action on a registered tool. |
| Reachable | Pass | source-verified | - | Feeding needs a herd and a kg inventory lot; both obtainable on the canonical opening. |
| Executed | Pass | source-verified | `advanceHerdForTick` | The hazard block runs in the live herd tick, not a helper. |
| Effective | Partial | source-verified | `feedHazardHealthFactor` | Both the feed-time and Night paths move health; the Night path additionally starves the herd through `feedQuality` and adds mortality. But the health penalty is charged on **every phase** (no `night` gate at `livestock-tick.ts:1453`), i.e. four times a day, while notice and mortality are Night-only (finding FH-4). |
| Observable | Partial | source-verified | `feedHazardLotNotice`, `observe.ts:511` | `FEED_HAZARD_LOT` is only raised for the four literal ingredient names; a damp/spoiled/wet-holding/copper active lot is downgraded silently (FH-2). The notice is not projected as an alert (F4). |
| Settled | Pass | source-verified | `settleMortality`, `livestockWriteOffEntries` | Nightly mortality settles head/value through the common write-off path. The feed-time copper head loss posts only the vet cost, not a mortality write-off (FH-9). |
| Repeatable | Pass | source-verified | - | Deterministic branch; no RNG here. |

## Stage verdict

Health cuts are **partially functional**. Health and dairy dumps do follow persisted lot truth, and Night mortality reaches settlement, but the observed hazard can be silent (FH-2), the daily exposure is applied four times (FH-4), and the high/medium distinction is numerically dead (FH-5).
