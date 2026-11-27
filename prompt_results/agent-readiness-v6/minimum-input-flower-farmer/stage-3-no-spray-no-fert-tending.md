# Stage 3 — No-spray / no-fert tending (minimum-input flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** deliberately avoid `createSprayWorkOrder`, `createFertilizerWorkOrder` and `spray_field`; use `scout_field` and hand weeding instead. Trace whether `fieldPestQuality`, `dailyQualityProduct`, and `floweringHeatGroup` actually degrade when inputs are withheld and whether alerts stay actionable.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108` (`scout_field`, `spray_field`); `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1411`, `#createFertilizerWorkOrder:903` | source-verified | Work-order tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `action` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/tools/registry-work-orders.ts:1411/903` | source-verified | No-op when agent withholds inputs; no forced spray. |
| Engine mutation | `src/farmbench/engine/agronomy.ts#fieldPestQuality:558`, `#pestPressureComponents:494`, `#createAgronomySystem:775`; `src/farmbench/engine/phenology.ts#dailyQualityProduct:604` | source-verified | Withheld inputs degrade live quality for catalog crops. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Per-tick and Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` (field chemical state) | source-verified | Bounded spray resistance/REI. |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Weed/resistance and pest alerts actionable. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | No cost posted when inputs withheld. |
| Bloom/heat | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1201-1235` | source-verified | No flower branch; `undefined` for flower. |

## Positive path

Withholding inputs is genuinely modeled for catalog crops: `fieldPestQuality:558` and `pestPressureComponents:494` lower quality when pest pressure is unmanaged, `dailyQualityProduct:604` folds that stress into stand quality, `createAgronomySystem:775` advances it per tick, and `domainObservationAlerts:1717` keeps the resulting alerts actionable. Skipping spray/fert orders posts no chemical cost (`postLedgerEntry:141`), so the low-input cost saving is real — not cosmetic — for a supported crop.

## Negative / guard path

The flower persona cannot exploit it: no flower stand exists (Stage 2) and `floweringHeatGroup('flower')` is `undefined` (`crop-zones.ts:1201-1235`). `fieldPestQuality`/`dailyQualityProduct` accept a stand but no flower grade band consumes the degraded quality, so lower stem grade is not expressed in any saleable flower lot. Observation alerts name catalog crops only. The generic degradation mechanics are live but unreachable by this strategy.

## Findings

- **MF-07 (High):** no flower-specific grade-degradation rule from withheld inputs; add a flower grade band consumed by `dailyQualityProduct:604`/`fieldPestQuality:558` and the flower grade table (FF-05 equivalent) — see [findings-and-fixes.md](findings-and-fixes.md).
