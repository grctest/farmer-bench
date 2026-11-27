# Stage 1: Orientation — bin/silo steward farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Lot moisture, wet-holding clocks, heating/mycotoxin risk, prep state, capacity, failed assets and enabling tools.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_storage_status` (`observability.ts`), `get_infrastructure_status`, `get_bin_safety_status` — phase `'*'` reads | source-verified |
| Provider schema / fallback | Read ids registered | source-verified |
| Dispatcher validation | Read-only | source-verified |
| Handler | `observe-views.ts:402,454` uses `drying.ts#grainStorageRiskReadout` with lot temperature | source-verified |
| Engine mutation | None on reads; caller weather overrides are not accepted by the read | source-verified |
| Scheduler / Night caller | `market-system.ts:405-415` advances wet clocks and computes heating each Night | source-verified |
| Persisted state / invariants | `assertBinEntryState`, `assertStateInvariants` check lot/structure ids and quantities | source-verified |
| Observation / alert | `siloHeatingRisk` surfaced with `enablingTool` in `buildObservation` | source-verified |
| Ledger / NAV / scoring | No posting on reads | source-verified |

## Positive path

The agent sees moisture, wet-holding hours, heating flags, prep multipliers and failed-asset gates before conditioning.

## Negative / guard path

A missing structure or lot is reported as absent; no hidden spoilage is inferred.

## Exact source citations

- `src/farmbench/tools/registry/observability.ts#getStorageStatus`
- `src/farmbench/engine/drying.ts#grainStorageRiskReadout`
- `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk`
- `src/farmbench/engine/bin-entry.ts#assertBinEntryState`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
