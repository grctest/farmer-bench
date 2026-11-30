# Stage 05 — Zone-scoped cut work orders

**Stage verdict:** Fan-out emits per-zone orders; no dedicated flower-cut operation/crew (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `planHarvestFanout`, `parseZoneScope`, `zone-fanout` | `zone-fanout.ts:190-244` | source-verified |
| `WORK_ORDER_OPERATIONS` admits flower-cut operation | not present (`scheduler/work-orders.ts:16-45`) | **F-08** — source-verified |
| `SPECIALTY_FOR_OPERATION` binds qualified cutter/crew | not present (`scheduler/index.ts:234-254`) | **F-08** — source-verified |
| Zone not at bloom / past cut window refused | `crop-zone-commit.ts:329-338` | source-verified |
| Queued zone cut has activation path | `activate_work_order` in scheduler | source-verified |

**Trace:** `TOOL_REGISTRY` → `planHarvestFanout` → scheduler work orders → `applyZoneDECommit` (harvest) → `harvestZone` → `ZoneCommodityLot` → ledger. Orders queue with an actionable activation path; no silent completion.

**Findings:** [F-08](../findings-and-fixes.md), [F-07](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scoring.ts#computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
