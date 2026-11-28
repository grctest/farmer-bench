# Stage 01 — Identity and profile — `potato_pvy` and `potato_blackleg`

**Stage verdict:** Partially functional

Profile key(s) resolve separately with the published bands and the documented provenance; check exact registry entry and stage gating. Both profiles exist exactly as published and are tagged provisional, but `potato_blackleg` cannot be selected by any caller because its stage window is a strict subset of earlier potato disease profiles.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Profile bands | `engine/pests.ts#PEST_PROFILES:98-254` | source-verified | PASS — `potato_pvy` 10/30 °C, 420 DD, no wetness threshold, 3,800¢/acre, 0.55 efficacy, 0.30 max loss; `potato_blackleg` 7.2/27 °C, 360 DD, 14 h wetness, 3,200¢/acre, 0.50 efficacy, 0.28 max loss. |
| Provenance | `engine/pests.ts:93-94 / inline comments at 187-191, 237-238` | source-verified | PARTIAL — `provisional: true` flag present, but no `PROVISIONAL_REGISTER` binding (PP7). |
| Scouting exposure | `tools/registry/field-work-advisory.ts#pestProfileForCrop:100-103` | source-verified | PASS — advisory selection includes provisional profiles, stage-gated. |
| Distinct provisional keys | `engine/pests.ts#PEST_PROFILES:192-222` | source-verified | PASS — two separate keys with the published bands and `provisional: true`. |
| Blackleg reachability | `engine/pests.ts#profileForCropState:285-309 / tools/registry/field-work-advisory.ts#pestProfileForCrop:100` | source-verified | FAIL — at `emergence` PVY precedes blackleg; at `vegetative` late blight precedes both; no stage selects blackleg (PP1). |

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
