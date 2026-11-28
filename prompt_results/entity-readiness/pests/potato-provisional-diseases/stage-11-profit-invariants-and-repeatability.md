# Stage 11 — Profit, invariants and repeatability — `potato_pvy` and `potato_blackleg`

**Stage verdict:** Partially functional

Reconcile a fixed-seed season, report technical support and economics separately, and state what a source-only audit cannot prove. 

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Tick survival | `engine/tick.ts#runTick / engine/state/invariants.ts#assertStateInvariants` | source-verified | PASS at source level — pressure/quality fields persist in stand telemetry; no runtime replay. |
| Scoring | `engine/scoring.ts#scoreFarmRun` | source-verified | PASS — inventory/NAV buckets include settled lots; no entity-specific liability unless booked by settlement. |
| Economic result | `engine/pests.ts#PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE:343` | source-verified | NOT DEMONSTRATED — flat 100,000¢/acre band; no realised per-acre profit or second-season replay. |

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
