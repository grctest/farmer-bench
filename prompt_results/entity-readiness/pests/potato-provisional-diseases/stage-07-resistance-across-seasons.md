# Stage 07 — Resistance across seasons — `potato_pvy` and `potato_blackleg`

**Stage verdict:** Partially functional

`resistanceFactorAfterSpray` and `projectResistanceTrajectory` are live; determine whether repeated same-mode sprays persist an entity-specific penalty. 

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Live resistance | `engine/application-constraints.ts#resistanceFactorAfterSpray:1516-1548` | source-verified | PASS — `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +tank-mix conflict. |
| Whole-field path | `engine/agronomy.ts#fieldMoaResistance:301-405` | source-verified | PASS — stamps label/rate/tank mix from completed work orders; cross-year seeding via trajectory. |
| Spatial path | `engine/spatial-nutrients-spray-health.ts` | source-verified | PASS — same constants consumed on the zoned path. |
| Entity specificity | `engine/application-constraints.ts#sprayModeOfAction` | source-verified | PARTIAL — resistance is chemistry/MOA based, not tied to this pest id. |

## Complete trace

1. Public tool/action and schema: `scout_field` (field_work, phase `*`, optional `zoneId`) publishes the advisory block; `get_field_status`/`observe` publish persisted pressure; spray/weed work orders carry the treatment action. No tool exposes a per-pest-id write channel for `potato_pvy` and `potato_blackleg`.
2. Registration and availability: tools are registered in `TOOL_REGISTRY` with uniqueness asserted (`tools/registry.ts:637-642`), filtered by `providerVisibleTools()` and `availableToolsForState()`; no placeholder or shadow profile registration exists for this entity.
3. Handler and engine mutation: scouting is a paid read (`scouting.ts`); pressure is advanced in `agronomy.ts#pestPressureComponents` via `advancePestPressure` with profile-gated guild/stage; infection pressure is computed in `crop-zones.ts` and persisted as stand telemetry at `agronomy.ts:1471-1472`.
4. Scheduler/Night caller: `tick.ts#runTick` → `agronomy.ts#advanceAgronomy` night telemetry → `labor-system.ts` night pass; settlement at `crop-completion.ts#applyHarvestCompletion`.
5. Persisted state and invariants: `cropStand.infectionPressure`, `cropStand.leafWetnessHours`, `cropQuality`/`settledPestProfileId` (read only), `scoutingHistory`; `assertStateInvariants` does not require a per-pest id.
6. Observation/alert: `pestObservationAlerts` → `observe-views.ts:2952`; `buildObservation` publishes pressure and enabling tool `spray_field`.
7. Ledger/NAV settlement: cost posting occurs on spray/weed work orders and treatment bands are booked through `pestSettlementEconomics` when a profile is selected at harvest; `computeNav` consumes the persisted lot value.

## Stage findings

Ranked detail is in `findings-and-fixes.md`. Every material claim above is `source-verified` from current source; `historical` items are identified in that file. No dispatcher probe was authorized, so nothing here is `runtime-probed`.
