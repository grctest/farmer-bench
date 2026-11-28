# Stage 02 — Pressure and infection model — `waterhemp`

**Stage verdict:** Partially functional

`pestDegreeDaysForDay`, `leafWetnessHours` and `diseaseInfectionPressure` implement the published bounded math; determine whether that math is the live per-day pressure for this entity. Degree-day/wetness/infection math exists and is bounded for disease profiles, but waterhemp is a weed; its live pressure is the generic hash-seeded weed component in `agronomy.ts#pestPressureComponents` with efficacy 0.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Degree-day math | `engine/pests.ts#pestDegreeDaysForDay:445-467` | source-verified | PASS — clamp to base/upper, mean of clamped min/max minus base. |
| Leaf wetness | `engine/pests.ts#leafWetnessHours:473-498` | source-verified | PASS — rain `min(24, precip×2.5)`, dew `min(10, max(0,12−tMin)×humidity×1.5)`. |
| Infection pressure | `engine/pests.ts#diseaseInfectionPressure:504-540` | source-verified | PASS — `thermal × wetness × canopy × (0.6+0.4×inoculum)`, default wet threshold 12, clamped 0..1. |
| Live per-day pressure | `engine/agronomy.ts#pestPressureComponents:494-555` | source-verified | PARTIAL — hash-seeded growth with 0 efficacy; profile selects only guild + stage. |
| Live weed pressure | `engine/agronomy.ts#pestPressureComponents:513-535` | source-verified | FAIL for species — hash-seeded growth, `herbicideEfficacy: 0`; profile selects guild only (WH2). |
| Seedbank | `engine/soil.ts#advanceWeedSeedbank:1134-1151` | source-verified | FAIL for species — species-agnostic escaped/controlled/cover growth. |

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
