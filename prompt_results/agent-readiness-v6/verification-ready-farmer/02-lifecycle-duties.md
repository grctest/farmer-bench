# 86 Stage 2 — Lifecycle duties

Gate: **Partial** (source-verified). Duties name real tools; there is no generic duty-execution tool (correctly), but duty *evidence* can be satisfied by a hand-typed log action string.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Catalog | `LIFECYCLE_CHAINS` + `PENDING_CATALOG_CHAINS`; `allDuties()` unions both; `chainTimeCostMinutes` sums minutes | `lifecycle-chains.ts:424-483` |
| Enabling tools | each duty lists `toolNames` (e.g. soil-test→`soil_test/get_soil_report`, plant→`plant_field/start_work_order`) | ibid. 99-130+ |
| Execution | actual domain tools (`husbandry_task`, `assign_task`, …) — no generic executor; `record_chain_audit` is recording only | tools registry (existence) |
| Automatic records | completion of recordable orders machine-files log rows (`recordCompletedWorkOrder` at scheduler completion; `withAutoRecordedWorkOrders` backfill in verify handler) | `scheduler/index.ts:2269`; `scheduler.ts:1100` |
| Evidence derivation | `dutyEvidenceFor`: completed work order matching duty, **or any logged action string ∈ duty.toolNames** | `chain-audit.ts:97-112` |
| Night notices | `lifecycleChainNotices` grain: chain window open/closing only, deduped by year/chain/stage, Night phase only, no duty/tool named | `lifecycle-chains.ts:62-89`; caller `events.ts:954-955` |
| Costs | duty minutes are published (`chainTimeCostMinutes`) but not charged by `record_chain_audit` | `chain-audit.ts:115-189` |

## Trace notes
- `PENDING_CATALOG_CHAINS` duties appear via `allDuties()` (care.ts caller) and aquaculture chain in `get_lifecycle_duties`, but `chainAuditReport` iterates only `LIFECYCLE_CHAINS` — pending duties can never become traceable/audited there. Scope ambiguity → Low (in V-06).
- Duty-evidence via log string is the V-01 channel (stage 5).
All source-verified; runtime not re-probed.
