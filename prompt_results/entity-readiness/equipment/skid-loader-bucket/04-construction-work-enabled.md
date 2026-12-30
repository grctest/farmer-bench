# Stage 4 — Construction work enabled

**Verdict: Partially functional (source-verified).** Evidence class:
`source-verified`.

## What is checked

A `construct` work order bound to `skid_loader_bucket` must change structure
condition (gaining `CONSTRUCT_CONDITION_GAIN_PCT = 10`, idempotent on
`lastConstructWorkOrderId`), and a non-construction job must be refused.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Tools | `start_work_order` (order 10) → `createOperationWorkOrder`; `activate_work_order` (order 12) → `resolveMachineBinding` + `machineCapabilityVerdict`; scheduler `runScheduler` | source-verified |
| Schema | `start_work_order` admits `operation`, `structureId`/`structure_id`, `assetId`/`asset_id`, `requiredAttachmentId`/`attachment_kind`, `fieldId`, `acres`, `zones`; closed | source-verified |
| Creation | construct requires `structureId` or `assetId` (`VALIDATION_ERROR` otherwise); `conditionGain` pinned to `CONSTRUCT_CONDITION_GAIN_PCT` and a differing caller value echoed in `ignoredArgs`; `effectData = { kind: 'construct_structure', structureId, conditionGain: 10, requiredAttachmentId?, attachmentKind? }` | source-verified |
| Field requirement | `fieldId` falls back to `asset.fieldId ?? first trafficable field ?? fields[0]`; the plan uses the bucket's 1.8 m width at fallback 6 kph (≈18.7 h for a 40-acre field) — field-coupled job (SLB-M1) | source-verified |
| Scheduling | scheduled as a normal work order; another active order holds the bucket/loader (`MACHINE_BUSY`); frozen soil pauses it (`frozenPaused`); progress uses `machineWorkRateFactor(condition)` | source-verified |
| Completion | `src/farmbench/engine/scheduler/index.ts` → `applyFieldOperationCompletion` → `applyStructureConstruction` | source-verified |
| Effect write | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`: condition += 10 (clamped at 100), `resaleValueCents = max(old, basis × condition / 100)`, clears failed infrastructure assets whose id matches/includes the structure, stamps `lastConstructWorkOrderId`, `constructYearIndex`, `constructDay`, `constructReady`, and emits `STRUCTURE_CONSTRUCTED` via `uniqueNoticeId` | source-verified |
| Idempotence | `lastConstructWorkOrderId === workOrderId` → `applied: false`; `structure.condition >= 100` → no-op; **`constructYearIndex === clock.yearIndex`** → no-op (hidden once-per-year gate, SLB-M2) | source-verified |
| Non-construct refusal | `WORK_ORDER_OPERATIONS` excludes unknown ops (`VALIDATION_ERROR`); at activation, a bucket bound to a harvest/spray/till order fails `attachment.capabilities.includes(operation)` → `IMPLEMENT_INCOMPATIBLE`; fleet capability gate returns `NO_CAPABLE_EQUIPMENT` when the bound machine lacks the op | source-verified |
| Persistence | structure mutation in `state.structures[]`; order `effectData` in `state.workOrders[]`; `assertStateInvariants` checks structure bounds and order references | source-verified |
| Ledger / NAV | `applyStructureConstruction` posts **no** cash and charges **no** price; the NAV consequence is `structure.resaleValueCents` (structures bucket), recomputed by `structureNavBasisCents`/`structureWriteDownCents` in `scoring.ts` | source-verified |
| Value size | opening farm: 6 structures at combined full-condition basis ≈ 9.33 M¢; 10 points each ≈ 0.93 M¢ NAV for 6 jobs (source arithmetic, not a runtime result) | source-verified |

## Why the gain is an exploit (SLB-C1 / EQ-C1)

`applyStructureConstruction` adds a flat 10 condition points (the same for any
structure and any amount of work). The bucket burns ~5 L/h and takes ~18.7 h per
40-acre construct job (~94 L, requiring a refuel on its 70 L tank), costing
around 50–70 k¢ per job and only ~0.9 condition point of wear; the NAV uplift
is ~37 k¢–357 k¢ per structure. There is no construction cost or worked-hour
pricing, so the whole sequence is strongly NAV-positive and the "work
performed" has no economic link.

## Findings

- **SLB-C1 / EQ-C1** (Critical) — flat construct gain, no priced work.
- **SLB-M1** (Medium) — construct is tied to a field and its trafficability.
- **SLB-M2** (Medium) — undisclosed once-per-year gate per structure.
