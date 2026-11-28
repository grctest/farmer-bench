# Stage 03 — The advisory-only trap — `potato_pvy` and `potato_blackleg`

**Stage verdict:** Partially functional

Separate genuinely dead advisory helpers from helpers that now have live callers; the prompt's blanket "no production callers" statement is stale. 

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| pestDegreeDayPressure | `engine/pests.ts#pestDegreeDayPressure:543` | source-verified | DEAD — zero callers in `src/` or `tests/`; documented advisory. |
| pestDailyGrowth | `engine/pests.ts#pestDailyGrowth:682` | source-verified | DEAD — zero callers anywhere; documented advisory. |
| pestLossBand | `engine/pests.ts#pestLossBand:755 → #pestSettlementEconomics:428 → crop-completion.ts:2198` | source-verified | LIVE — prices real harvest settlement; stale prompt claim resolved. |
| projectResistanceTrajectory | `engine/pests.ts#projectResistanceTrajectory:815 → agronomy.ts:333` | source-verified | LIVE — seeds season-opening resistance; stale prompt claim resolved. |
| pestTreatmentDecision | `engine/pests.ts#pestTreatmentDecision:583 → #pestObservationAlerts:389 / field-work-advisory.ts:163` | source-verified | LIVE — advisory + alerts; stale prompt claim resolved. |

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
