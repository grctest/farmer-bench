# Stage 04 — Live settlement path — `waterhemp`

**Stage verdict:** Partially functional

Trace `advancePestPressure` → `crop-zones.ts#cropWeatherStress` → `crop-completion.ts#applyHarvestCompletion` and ask whether this entity reaches persisted crop/zone quality or yield. Weed passes, seedbank and resistance settle generically, but no species-specific waterhemp pressure or 1,800¢/acre charge reaches persisted crop state.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| advancePestPressure caller | `engine/agronomy.ts:513` | source-verified | PASS — live in `pestPressureComponents`. |
| crop-zones infection | `engine/crop-zones.ts:1476,1489,1500` | source-verified | LIVE but profile-selected by first match; writes `infectionPressure` telemetry via `agronomy.ts:1471-1472`. |
| Harvest settlement | `engine/crop-completion.ts:1920,2185-2202` | source-verified | See entity-specific rows. |
| Weed charges | `engine/agronomy.ts#weedCompletionCharges:412-439 / application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` | source-verified | FAIL — 800/1,400/2,800¢/acre, never 1,800¢ (WH2). |
| Species seed return | `engine/application-constraints.ts#weedSeedBankEntryAfterControl:1496` | source-verified | FAIL — only test callers; `weedSeedBaseReturn` recognises waterhemp but the helper is not live (WH2). |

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
