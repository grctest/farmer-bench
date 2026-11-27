# Stage 5 — Units and quality per zone (flower-zone specialist)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** trace `fieldZonesYieldFactor`, `dailyQualityProduct`, `withStandTelemetry`; verify a stem/bunch unit is preserved per zone and no `bu` fallback or root-weight unit converts a flower lot.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536` | source-verified | Zone telemetry reads registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/crop-zones.ts#withStandTelemetry:1259` | source-verified | Writes defined telemetry fields per stand. |
| Engine mutation | `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor:170`; `src/farmbench/engine/phenology.ts#dailyQualityProduct:604` | source-verified | Per-zone yield factor and daily quality live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/storage-state.ts#InventoryLotState:39` | source-verified | `unit` free string; no per-zone unit tag. |
| Observation | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484` | source-verified | Zone quality visible generically. |
| Ledger / NAV / scoring | `src/farmbench/engine/postharvest.ts#lotQuantityKg:166`; `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg:196` | source-verified | Weight-unit converters only. |

## Positive path

`fieldZonesYieldFactor:170` scales yield per zone, `withStandTelemetry:1259` writes per-stand quality/heat/frost telemetry, and `dailyQualityProduct:604` folds stress into quality — all live and persisted for catalog crops. Zone-level quality variation is real.

## Negative / guard path

There is no stem/bunch unit per zone: `InventoryLotState.unit` is a free string (`storage-state.ts:39`) with no zone or enterprise tag, `lotQuantityKg:166` and `rawLotQuantityKg:196` convert only weight units, and `isRootWeightUnit:74` recognizes `cwt`/`t`/`short_ton`. A zoned flower lot would therefore fall back to a grain-style unit, violating the no-bushel requirement. No flower stand exists to carry the quality factor.

## Findings

- **FZ-02 (Critical):** add a per-zone stem/bunch unit and zone-tagged lot identity at `src/farmbench/engine/state/storage-state.ts#InventoryLotState:39` and `src/farmbench/engine/crop-zones.ts#withStandTelemetry:1259`.
- **FZ-05 (High):** no no-bushel-fallback guard tying a zone lot to a non-grain unit.
