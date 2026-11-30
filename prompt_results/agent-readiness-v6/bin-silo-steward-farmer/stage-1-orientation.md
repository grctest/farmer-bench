# Stage 1 — Orientation (bin-and-silo steward farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`: lot moisture, wet-holding clocks, heating/mycotoxin risk, prep state, capacity, failed assets, enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Three status reads registered once in observability/infrastructure registries. | source-verified |
| Reachable | Provider-visible under `registry.ts:741,715`. | source-verified |
| Executed | Dispatcher `invokeTool:901` routes reads. | source-verified |
| Effective | `grainStorageRiskReadout:920` derives risk from persisted lot moisture/temperature; heating surfaced at `observe-views-slices.ts:133,190`. | source-verified |
| Observable/recoverable | Alerts name `repair_infrastructure_asset` where applicable. | source-verified |
| Settled/durable | Read-only; lot/structure state persists. | source-verified |
| Repeatable/economical | Pure reads; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`.
- **Registration/availability:** observability/infrastructure registry; `TOOL_REGISTRY:579`.
- **Handler:** status read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none; risk written by Night storage/drying systems.
- **Persisted state/invariants:** lots, structures; `assertBinEntryState:361`, `assertStateInvariants:115`.
- **Observation/alert:** `drying.ts#grainStorageRiskReadout:920`, `observe.ts#buildObservation:2702`.
- **Ledger/NAV:** none at read time.
- **Exact symbols:** `src/farmbench/engine/drying.ts:920`; `src/farmbench/engine/observe-views-slices.ts:133,190`; `src/farmbench/engine/storage-logistics.ts:603`; `src/farmbench/engine/bin-entry.ts:361`.

## Positive path
Store a wet lot and open status; assert moisture, wet-holding clock and heating risk are visible before sale.

## Negative / guard path
Inspect a failed bin; assert safety status and repair enabling tool.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
