# Stage 01 — Identity and profile — `waterhemp`

**Stage verdict:** Fully functional

Profile key(s) resolve separately with the published bands and the documented provenance; check exact registry entry and stage gating. One registry entry with the published weed band and host crops; scouting can name it because `pestProfileForCrop` includes provisional and weed pressure leads on corn/soybean.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Profile bands | `engine/pests.ts#PEST_PROFILES:98-254` | source-verified | PASS — weed, `cropIds: [corn, corn_early, soybean]`, 10/35 °C, 250 DD, no wetness threshold, 1,800¢/acre, 0.85 efficacy, 0.30 max loss. |
| Provenance | `engine/pests.ts:93-94 / inline comments at 187-191, 237-238` | source-verified | PARTIAL — no `provisional` flag and no register binding for its estimate bands (WH6). |
| Scouting exposure | `tools/registry/field-work-advisory.ts#pestProfileForCrop:100-103` | source-verified | PASS — advisory selection includes provisional profiles, stage-gated. |

## Complete trace

1. Public tool/action and schema: `scout_field` (field_work, phase `*`, optional `zoneId`) publishes the advisory block; `get_field_status`/`observe` publish persisted pressure; spray/weed work orders carry the treatment action. No tool exposes a per-pest-id write channel for `waterhemp`.
2. Registration and availability: tools are registered in `TOOL_REGISTRY` with uniqueness asserted (`tools/registry.ts:637-642`), filtered by `providerVisibleTools()` and `availableToolsForState()`; no placeholder or shadow profile registration exists for this entity.
3. Handler and engine mutation: scouting is a paid read (`scouting.ts`); pressure is advanced in `agronomy.ts#pestPressureComponents` via `advancePestPressure` with profile-gated guild/stage; infection pressure is computed in `crop-zones.ts` and persisted as stand telemetry at `agronomy.ts:1471-1472`.
4. Scheduler/Night caller: `tick.ts#runTick` → `agronomy.ts#advanceAgronomy` night telemetry → `labor-system.ts` night pass; settlement at `crop-completion.ts#applyHarvestCompletion`.
5. Persisted state and invariants: `cropStand.infectionPressure`, `cropStand.leafWetnessHours`, `cropQuality`/`settledPestProfileId` (read only), `scoutingHistory`; `assertStateInvariants` does not require a per-pest id.
6. Observation/alert: `pestObservationAlerts` → `observe-views.ts:2952`; `buildObservation` publishes pressure and enabling tool `spray_field`.
7. Ledger/NAV settlement: cost posting occurs on spray/weed work orders and treatment bands are booked through `pestSettlementEconomics` when a profile is selected at harvest; `computeNav` consumes the persisted lot value.

## Stage findings

Ranked detail is in `findings-and-fixes.md`. Every material claim above is `source-verified` from current source; `historical` items are identified in that file. No dispatcher probe was authorized, so nothing here is `runtime-probed`.
