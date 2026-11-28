# Stage 10 — Failure modes and recovery — `potato_pvy` and `potato_blackleg`

**Stage verdict:** Partially functional

Enumerate out-of-stage, insufficient cash, blocked label/PHI, weather-washed spray, untreated outbreak, caller-forged efficacy and duplicate treatment; each must be specific and non-destructive. 

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Out-of-stage | `engine/agronomy.ts#pestPressureComponents:539-549` | source-verified | PASS — pressure zeroed outside `susceptibleStages`, no rejection needed. |
| Insufficient cash | `tools/registry/field-work.ts:832,1054 / engine/beneficials.ts:162` | source-verified | PASS — `INSUFFICIENT_FUNDS` before post on priced field/beneficial actions. |
| Label/PHI/REI | `engine/application-constraints.ts / engine/crop-interventions.ts#reiEntryOutcome` | source-verified | PASS — `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, REI block with logged override. |
| Weather-washed spray | `engine/agronomy.ts#fieldPestQuality:591-609` | source-verified | PASS — drift reduces the canopy-reset ceiling; non-destructive. |
| Caller-forged efficacy | `engine/pests.ts#pestTreatmentDecision:605-608` | source-verified | PARTIAL — overrides are advisory only; settlement reads profile values from state. |
| Duplicate treatment | `engine/application-constraints.ts#DUPLICATE_SPRAY` | source-verified | PASS — same-product repeat refused before a second charge. |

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
