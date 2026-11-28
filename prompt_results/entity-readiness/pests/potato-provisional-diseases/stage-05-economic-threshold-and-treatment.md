# Stage 05 — Economic threshold and treatment — `potato_pvy` and `potato_blackleg`

**Stage verdict:** Partially functional

`economicThresholdPressure` is live as the vertebrate pressure floor; treatment charges come from work-order/label paths, not directly from the profile cost. 

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| economicThresholdPressure | `engine/wildlife.ts:332,450` | source-verified | PASS — sets vertebrate pressure floor; clamped cost/(value×loss×efficacy). |
| Profile cost in decision | `engine/pests.ts#pestTreatmentDecision:601-637` | source-verified | PASS for advisory — uses profile cost/efficacy; optional caller overrides are advisory only. |
| Applied charge | `engine/agronomy.ts#weedCompletionCharges:412-439 / crop-protection work orders` | source-verified | PARTIAL — spray/weed charges come from label and weed ladders, not the profile band. |
| Label/REI/buffer/calibration | `engine/application-constraints.ts / engine/crop-interventions.ts` | source-verified | PASS — `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `REI` gates on the spray path. |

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
