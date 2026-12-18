# Stage 7 — Repair and parts

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| `repair_structure` provider-visible with matching schema | `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` (742–744), entry at 499–505; included via `machineryToolEntries` 1608 | source-verified | pass |
| Repair restores condition and clears `stormDamagePct` only at full condition | `machinery-repair.ts` 574–618: proportional reduction for partial repair, zero at `repairedCondition >= 100` | source-verified | pass |
| Partial repairs reduce damage proportionally | `stormDamagePct = round(stormDamagePct * (100 - repairedCondition) / lossBefore)` (602–610) | source-verified | pass |
| Parts and labour post to the ledger once | `applyEffects` `post` entry (`repairs` debit / `cash` credit) at 619–636 | source-verified | pass |
| Storm-broken barn can reach repair | `PRECONDITION_FAILED` requires `constructReady` + completed construct order + delivered, non-grounded, construct-capable machine (`machinery-repair.ts` 522–560) | source-verified | partial → BS-REPAIR-LOADER-GATE |
| Second claim in same tick cannot mint condition or clear damage twice | Condition capped at 100; cost proportional; no once-key stamp but repeated calls only pay to reach full | source-verified | pass (bounded) |
| Opening fleet can satisfy the loader precondition | `catalog/data/equipment.json#starting_fleet` (1001–1062) has no construct-capable machine; catalog construct rows exist at 429/458/487/516/935/962/990 | source-verified | fail → BS-REPAIR-LOADER-GATE |

## Complete end-to-end trace

- **Public tool / action and schema.** `repair_structure` (domain `machinery`, phase `M/A/E`, order 46.5) reads `structureId`/`structure_id` and `conditionGain` (default 20, capped by `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT`). Its provider schema is generated from the description plus the domain fallback keys, which admit `structureId` (`input-schema-fallbacks.ts` line 945). Enabling tools published on rejection: `start_work_order` then `activate_work_order`.
- **Registration and availability predicate.** `repairStructureToolEntries` is the filtered structure-only slice of `repairToolEntries`; the full group is spread into `machineryToolEntries` (line 1608) and thus into `TOOL_REGISTRY` (line 189). Unique-name assertion guarantees one entry.
- **Handler.** Validates structure id, finds a completed `construct` order matching `structure.lastConstructWorkOrderId`, verifies `constructReady`, a delivered, non-grounded, in-service construct-capable loader, validates `conditionGain`, checks cash, computes `costCents = max(1, round(basis * gainApplied / 100))`, scales `stormDamagePct`, and clears linked storage failure at full condition.
- **Engine mutation.** `applyStructureConditionWrite` stamps the stable basis and recomputes resale; `clearLinkedStorageFailure` is called only at full condition.
- **Scheduler / Night caller.** The prerequisite construct work order is created by `registry-work-orders.ts` lines 838–895 and completed by the scheduler; `applyStructureConstruct` (`infrastructure-assets.ts` 1597+) sets `constructReady`.
- **Persisted state and invariants.** `constructReady`, `lastConstructWorkOrderId`, `lastConstructMachineId`, `stormDamagePct`, condition and resale persist on `state.structures`; `assertStateInvariants` bounds condition and validates ledger balance.
- **Observation / alert.** `get_structure_status` publishes condition, capped `stormDamagePct`, `cause` and `enablingTool: repair_structure`; asset-watch rows point damaged structures to `repair_structure` (`observe-views.ts` 2583).
- **Ledger / NAV settlement.** One `repairs`/`cash` posting; NAV recovers through `structureWriteDownCents` as condition rises, from the same stable basis used for pricing, so a low-condition repair cannot compound NAV.
- **Evidence class.** **source-verified**; catalog machine rows are **committed-artifact**.

## Notes

The mechanic itself is faithful: partial repairs reduce the recorded storm damage proportionally and only a full-condition repair clears it; cost is derived from the full-condition basis, not the written-down resale. The reachability caveat is that no opening fleet machine carries `construct`, so a freshly storm-broken barn cannot be repaired until the agent buys a loader and books, activates and completes a construct work order. The enabling tools are published, so this is material friction rather than a dead capability.
