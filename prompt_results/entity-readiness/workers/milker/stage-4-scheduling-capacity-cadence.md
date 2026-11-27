# Stage 4 — Scheduling, capacity and milking cadence

A 2-versus-3 milking routine is settable and changes yield/mastitis, but it consumes no crew hours and charges no wage; the advertised 2–3 hours per 40 cows budget is not implemented.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `manage_livestock action=set_milking_routine` accepts `timesPerDay`/`times_per_day` 2 or 3; `get_action_capacity` exists | source-verified |
| Reachable | Pass | Herd must exist (`livestock.ts:18-19`); `times !== 2 && times !== 3` rejects | source-verified |
| Executed | Partial | Routine persists on herd; `collect` is instantaneous, not scheduled | source-verified |
| Effective | Partial | `dailyMilkKg` ×1.15 at 3x; mastitis 0.004→0.008; no capacity or wage effect | source-verified |
| Observable and recoverable | Pass | `milkingsPerDay`/`missedMilkings` in `get_herd_status`; missed milkings increment nightly | source-verified |
| Settled and durable | Partial | Milk revenue settles; routine has no labour ledger line | source-verified |
| Repeatable and economical | Fail (economic claim) | 3x milking is free incremental yield apart from mastitis risk | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `manage_livestock action=set_milking_routine` (`tools/livestock/registry-livestock-husbandry.ts:911-939`), alias `times_per_day`; `manage_livestock action=collect` (`tools/livestock/livestock.ts:16-20`); `get_action_capacity`. Fallback keys for `manage_livestock` include `action`, `hours`, `product`, `productId`, `unit`, `animalIds`, `tankTempC`, `quantityKg` (JSON per-tool table + `COMMON_TOOL_ARG_KEYS`).
2. **Registration/availability predicate.** `manage_livestock` order 81, domain `livestock`, phase M/A/E, `available: state.livestock.length > 0`, `prerequisite: 'livestock'` (`livestock.ts:18-19`); `availableToolsForState` enforces both (`registry.ts:498-516`).
3. **Handler.** `set_milking_routine` writes `herd.milkingsPerDay` (`registry-livestock-husbandry.ts:923-927`); `collectLivestock` (`registry-livestock.ts:665-1002`) gates on parlor/robot then decrements product units and mints a lot.
4. **Engine mutation.** `dailyMilkKg(cow, milkingsPerDay)` (`dairy-operations.ts:53-65`) applies `frequencyFactor 1.15` at 3x; `missedMilkingFactor` (`:68-73`) cuts yield 15% per missed session; `collect` stamps `lastMilkDay`, `lastMilkYear`, `missedMilkings: 0` (`registry-livestock.ts:934-940`).
5. **Scheduler/Night caller.** `capacityResourcesForState` (`scheduler/capacity.ts:80-110`) derives `crew = 1 + employed`, `machines` from serviceable fleet — no 2–3 h/40-cow budget. Night tick increments lactation, SCC decay and mastitis draw (`livestock-tick.ts:673-704`), computes `missed` from `lastMilkDay` (`:684-688`) and persists `missedMilkings` (`:1149`). No work order for milking exists (`scheduler/work-orders.ts:16-39`).
6. **Persisted state + invariants.** `HerdState.milkingsPerDay`, `missedMilkings`, `lastMilkDay`, `lastMilkYear`, `tankTempC`, `scc`, `mastitis` (`state/herd-state.ts:180-191`); validated by livestock invariants (`state/invariants-livestock.ts`).
7. **Observation/alert.** `get_herd_status` publishes cadence/missed milkings (`tools/registry/foundation.ts:485-486`); warm-tank alert names `cool_tank` (`observe-alerts.ts:998-1003`); `get_dairy_status` publishes tank/cooler/dumpShare (`animal-care.ts:1337-1350`).
8. **Ledger/NAV settlement.** Collect posts inventory debit / livestock_sales credit at catalog value (`registry-livestock.ts:917-929`); sale applies component/SCC multiplier and tank/dump spoilage (`registry-livestock-sales.ts:745-794`). No wage/hours posting exists for any milking, 2x or 3x.
9. **Exact source symbols.** `engine/dairy-operations.ts:53-73,392-446`; `engine/scheduler/capacity.ts:80-110,123-161`; `engine/livestock-tick.ts:673-704,1149,1243`; `engine/scheduler/work-orders.ts:16-39`; `tools/livestock/registry-livestock-husbandry.ts:911-939`; `tools/livestock/registry-livestock.ts:665-1002`; `tools/registry/foundation.ts:485-486`.
10. **Evidence class.** Source-verified. Prior dairy audit `entity-readiness/animals/dairy-cow/findings-and-fixes.md:20-28` (DC-02, historical) independently reached the same no-labour-binding conclusion; it was consulted only after source derivation. Finding MK-02 (High).
