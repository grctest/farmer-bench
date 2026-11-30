# Stage 6 — Interaction with the enterprise it serves

**Stage verdict:** Functional (live water consumer)
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Stock-water consumer | `water-operations.ts#waterSystemStatus 201-237` | source-verified |
| Pump service factor | `infrastructure-assets.ts#infrastructureKindFactor(state,'pump')` | source-verified |
| Power availability NAV bucket has no producer | `scoring.ts 450-452 / infrastructure-service.ts#INFRASTRUCTURE_SERVICE_DERATES pump:0` | source-verified |

## Complete trace

- **Exposed:** status tool exposes `waterServiceAvailable`
- **Reachable:** any registered pump with a field id or global scope
- **Executed:** `waterSystemStatus` multiplies `supplyL` by the pump factor
- **Effective:** failed pump derates stock-water supply, not merely a notice
- **Observable:** derated supply is readable from drainage/water status
- **Settled:** no separate cash posting; effect is on production read
- **Repeatable:** repair restores factor to 1

## Fix / next step

None required. Do not credit `extendedSystems.power.availabilityFactor` — it has no producer.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`. `waterSystemStatus` reads the live pump derate. No dispatcher probe, live provider, `bun test` or full suite was run.
