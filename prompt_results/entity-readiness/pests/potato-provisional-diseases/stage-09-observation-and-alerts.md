# Stage 09 — Observation and alerts — `potato_pvy` and `potato_blackleg`

**Stage verdict:** Partially functional

Scouting/field status and threshold alerts should disclose pressure, economic threshold, stage window and the next enabling tool. 

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| scout_field | `tools/registry/field-work.ts:17.5 (397-510)` | source-verified | PASS — advisory block via `pestEpidemiologyAdvice` with pressure, threshold and enabling tool. |
| pestObservationAlerts | `engine/pests.ts#pestObservationAlerts:352-404 / observe-views.ts:2952` | source-verified | PARTIAL — names pressure and `spray_field`, but excludes provisional profiles and omits the stage window/numeric threshold. |
| buildObservation | `engine/observe.ts#buildObservation:2377` | source-verified | PASS — observation tail publishes pressure/leaf wetness where persisted. |
| Provisional alerts | `engine/pests.ts#pestObservationAlerts:377-388` | source-verified | FAIL — called without `includeProvisional`, so neither profile can raise a threshold alert; message omits stage window (PP4). |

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
