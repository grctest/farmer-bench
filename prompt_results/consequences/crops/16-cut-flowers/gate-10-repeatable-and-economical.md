# Gate 10 — Repeatable and economical

A second four-cut season must terminate without harness faults, guard paths must fail safely, and technical support must be reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field`, `create_harvest_work_order`, `hold_flowers`, `settle_florist_demand`, `end_day`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry/clock.ts#clockToolEntries` |
| Registration/availability predicate | Per-phase availability and work-order resource binding apply on every cycle. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Handler | Completion re-checks readiness; settlement keys are per crop/year/day so a second season has fresh keys. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` |
| Engine mutation | Cycle renewal at day 365 resets only `cutsThisYear`; grade/cull/demand history persists. | `src/farmbench/engine/phenology.ts#flowerCutCycleForYear`, `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` |
| Scheduler/Night caller | Night closes the phase and applies decay/energy without harness faults on guard paths. | `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Series of cut counters, lot ids, settlement records and ledger postings across 365/730 days. | `src/farmbench/engine/state/types.ts`, `src/farmbench/persistence/snapshot-storage.ts` |
| Observation/alert | Year-scoped budgets keep revenue/cost/margin per `yearIndex`. | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| Recovery action | Cooler build/repair and accepted cull remain reachable in the second season. | `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` |
| Buyer/disposal gate | Fresh-year headroom is seeded from `floristDemandCapBunches(state, cropId, yearIndex)`, not a carried counter. | `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches` |
| Ledger/NAV settlement | Ledger postings accumulate; NAV reads terminal structures and lots. | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

Guard paths fail safely: an out-of-window or exhausted-cycle cut throws a domain `TypeError` at `src/farmbench/engine/crop-completion.ts:1254` before any mint; a missing/failed cooler queues the order with `COOLING_REQUIRED` rather than crashing (`:1302`); a full cooler refuses with `COOLER_FULL`; an over-capacity florist request refuses with `CAPACITY_EXCEEDED`. None of these advances cash.

Economic viability is **not verifiable** source-only and is reported separately: the catalog basis is 650 cents/bunch at `estimate`/`low` confidence; the reference year is unprofitable on seeds 1/2/3 (committed-artifact). A grade-blind florist price (F-CF-01) further weakens the economic case because better-grown bunches cannot earn a premium at that outlet. A second season cannot be claimed to terminate fault-free without a dispatcher probe; this audit records source-level repeatability only.

Verdict: Partially functional. Evidence class: source-verified (economics: committed-artifact / not verifiable).
