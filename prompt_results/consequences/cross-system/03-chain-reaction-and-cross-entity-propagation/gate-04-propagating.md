# Gate 04 — Propagating

Each hop has a persisted carrier and a live reader at the target entity.

## Trace tuple

- **Public tool/action and schema**: origin and downstream tools.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: downstream consumers.
- **Engine mutation**: target state fields.
- **Scheduler/Night caller**: target systems.
- **Persisted carrier → live reader**: see table.
- **Observation/alert**: target notice.
- **Recovery action**: break the hop.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: see table.
- **Evidence class**: source-verified.

## Assessment

| Hop | Persisted carrier | Live reader at target |
|---|---|---|
| Sick animal → herd | `HealthEpisodeState.herdId`, `HerdState.disease` | [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]], [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] |
| Herd → buyer/processor | `disease`, `treatments`, `milkHoldUntilTick`, `movements` | `livestockSaleGate`, `processorDeliveryAcceptance` (call sites gate first) |
| Wet grain → bin/dryer/buyer | `wetHoldingHours`, `moisturePct`, `donRiskPct`, `heatDamageApplied` | [[src/farmbench/engine/storage-logistics.ts#storageAirForDay]], [[src/farmbench/engine/drying.ts#effectiveGradeForLot]], market-system hold gate |
| Broken machine → window | `MachineState.condition`, `WorkOrderState.machineId`/status | [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]], [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]] |
| Water → soil → crop | `FieldState` water/burst, right usage | [[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]], [[src/farmbench/engine/soil.ts#isTrafficable]] |
| Drift → neighbour | `NeighbourState.standing`, complaint history | [[src/farmbench/engine/community.ts#communityTermsMultiplier]] read by `marketing-contracts.ts:1320` and community sale |
| People → capacity | worker illness/injury, `OwnerWellbeingState` | [[src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier]] |
| Storage/finance → NAV | ledger postings, uncovered obligations | [[src/farmbench/engine/scoring.ts#computeNav]] |

One hop is partial: the control-zone distance hop can be skipped for a non-avian herd with unresolved distance and can be widened by a caller value (F1).

**Result: PARTIAL — F1.**
