# Stage 1: Orientation — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`get_field_status`, `get_drainage_status`, `manage_water_ops action=status` and `get_infrastructure_status` exposing waterlogging, outlets, blowouts, condition and inspection dues with enabling tools.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entries | `get_field_status`/`get_drainage_status` observability reads; `manage_water_ops` (`water`, action `manage_water`, `M/A/E`) with `status` action | source-verified |
| Status payload | `get_drainage_status` reports `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `blowoutProbability` and `enablingTool: 'repair_tile'` | source-verified |
| Water status | `manage_water_ops action=status` reports outlet and drainage status | source-verified |
| Compact observation | `buildObservation` declares `tileInstalled`, `outletBlocked`, `outletControl`, `effectiveDrainageMmPerDay` fields but no producer writes them | source-verified |
| Enabling tools | Blowout alert names `repair_tile`; infrastructure notices name repair tools | source-verified |
| Dispatcher | Reads are `readOnly` and phase-agnostic | source-verified |
| Ledger / NAV | Read-only | source-verified |

## Positive path

An agent reads raw drainage status, sees a blowout probability and the named `repair_tile` enabling tool, and can act.

## Negative / guard path

**L-63-1:** an agent relying on the compact `buildObservation` field projection sees no outlet or inspection data even though the type declares it and `get_field_status` exposes raw drainage.

## Exact source citations

- src/farmbench/tools/registry/observability.ts#observabilityToolEntries
- src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries
- src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries
- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection

## Evidence labels

**source-verified** for all rows; prior report **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **L-63-1 (Low):** declared-but-unpopulated drainage fields in compact observation.
