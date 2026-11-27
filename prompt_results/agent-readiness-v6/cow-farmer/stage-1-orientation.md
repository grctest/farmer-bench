# Stage 1 — Orientation (cow)

**Stage verdict:** Partially functional.

**Scope:** `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage status`, `get_profit_levers`, `get_observation`: calving dates, lactation stage, care-due reasons, feed cover, manure standing and next enabling tool.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | source-verified | Read surfaces registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Projected view. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gating. |
| Handler | `src/farmbench/tools/registry/foundation.ts:357,456` | source-verified | Projects `lactationDay`, `coolerCapacityCPerTick`. |
| Engine mutation | `src/farmbench/engine/observe-views.ts:1326,1426` | source-verified | Read-only view. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Reproduction/diagnostic passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified | Livestock record bounds. |
| Observation | `src/farmbench/engine/observe-alerts.ts:1040-1045` (dry-off), `src/farmbench/engine/zone-observability.ts:377-419` | source-verified | Due-dry-off and lactation view published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | No orientation posting. |

## Positive path

Status tools expose herd id, head, `lactationDay`, cooler capacity, care-due reasons and reproduction state; `observe-alerts` names `manage_livestock` for due dry-off.

## Negative / guard path

The cooler capacity published by `foundation.ts:456` comes from `cooler.capacityCPerTick ?? 0`, so a fresh cow with no cooler advertises zero cooling; the agent must discover `service_cooler` from the animal-care description (`animal-care.ts:1260`), which does not state that its restored capacity is capped at 1.5 °C/tick.

## Findings

- COW-01 (High) is visible here as a misleading cold-chain readout — [findings-and-fixes.md](findings-and-fixes.md).
