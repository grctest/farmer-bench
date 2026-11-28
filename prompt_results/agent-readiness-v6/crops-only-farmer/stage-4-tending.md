# Stage 4 — Tending — crops-only farmer

**Verdict: Partially functional. Evidence: source-verified.**

Scouting, pest pressure, label/REI gates, weather windows, `manage_water_ops`, tillage, termination, cover crops and amendments must change soil/crop state and remain recoverable.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `scout_field`, `soil_test`, `manage_water_ops`, `set_tillage_system`, `terminate_crop`, spray work orders | field/observe/water/tillage groups | all registered | source-verified |
| Effective | `engine/agronomy.ts`, `engine/crop-interventions.ts`, `engine/spatial-nutrients-spray-health.ts` | engine-derived efficacy/resistance; worked-fraction-capped applications | caller-supplied rates bounded by schema (`V6_HANDLER_ARG_KEYS`) | source-verified |
| Weather windows | `engine/agronomy-field-weather.ts`, `tools/registry/work-windows.ts` | spray/harvest windows enforced | blocked work recoverable, not paid-and-forgotten | source-verified |
| Zones | `engine/run-config.ts#isCanonicalStandardConfig` | `:322`; standard runs bit-identical | zone work requires `realism_v1`; no `zoneCapable` in field status (CRO-03) | source-verified |
| Ledger | `engine/agronomy-charges.ts`, `engine/ledger.ts#postLedgerEntry` | charges once on bound completion | reconciled | source-verified |

## Trace

- **Exposed / reachable:** all tending actions registered; label/REI and weather gates enforced before charge.
- **Executed / effective:** interventions change persisted crop/soil state; resistance published once and consumed by spray gate and scouting advice (v4 sweep).
- **Observable / recoverable:** blocked work names enabling tool; weather-driven pauses keep resumable orders.
- **Settled / durable:** charges post once; invariants hold.
- **Repeatable:** guard paths fail safely.
- **Capability gap:** a strictly crops-only agent on the default `standard` ruleset cannot use zone slicing and gets no tool-level signal about why (CRO-03).

## What works
Label/REI, weather windows, state-derived resistance and recovery paths are live.

## What is broken or missing
CRO-03 (Medium) — `ruleset` and `zoneCapable` not projected in `get_field_status`; zone requests under `standard` lack a specific code.

## How to fix
Publish `ruleset` and `zoneCapable` in `get_field_status` and name the enabling run flag (`--ruleset realism_v1`) in zone-related rejections.
