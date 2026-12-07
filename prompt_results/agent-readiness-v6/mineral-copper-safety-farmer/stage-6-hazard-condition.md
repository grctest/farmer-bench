# Stage 6 - Hazard and condition interplay

Do `manage_livestock action=feed` hazard inputs and the Night active-feed-lot path reach condition, mortality and observations for mycotoxin, abrupt switch, species cross-use and copper mismatch without bypassing mineral safeguards?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | feed action + hazard observations |
| Reachable | Pass | lot/ration inputs |
| Executed | Pass | `assessFeedHazard`, `feedHazardTrigger`, `feedHazardHealthFactor` live |
| Effective | Pass | hazard reaches health/condition/mortality |
| Observable/recoverable | Pass | feed-hazard observations name remediation |
| Settled/durable | Pass | condition/mortality persisted |
| Repeatable | Pass | each feed tick |

## Trace

- **Tool/schema:** `manage_livestock action=feed` (`inventoryLotId`, `quantityKg`, `components`, `rationId`, hazard keys).
- **Registration/availability:** `registry-livestock.ts#manageLivestock`.
- **Handler:** feed handler; Night herd pass.
- **Engine mutation:** `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`; `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`; `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`; `livestock-reserves.ts#conditionDrift`, `#dailyMortality`.
- **Scheduler/Night caller:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- **Persisted state/invariants:** herd health/condition, active feed lot.
- **Observation/alert:** feed-hazard view in `buildObservation`.
- **Ledger/NAV:** feed value charged through inventory.
- **Source symbols:** as listed; `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `#bcsTrend`.
- **Evidence class:** source-verified.

## Assessment

Functional. The prior "hazard helpers have no live tick caller" concern is refuted - `feedHazardTrigger`, `assessFeedHazard` and `feedHazardHealthFactor` are reachable from the Night herd pass. A copper-mismatch feed hazard is priced flat on the feed path by design while the minerals path uses dose progression; both reach condition/health without bypassing the withdrawal gate.
