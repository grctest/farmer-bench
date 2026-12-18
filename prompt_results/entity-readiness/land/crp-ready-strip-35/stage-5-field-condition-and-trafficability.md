# Stage 5 — Field condition and trafficability

**Verdict: Fully functional.** Trafficability, water stress, erosion/runoff and frost/hail microclimate are read before work is committed and published in field status. Evidence: source-verified. Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status`, `get_field_microclimate`, `scout_field` | `observability.ts` order 1.5 / 2378, phase `*`; field-work advisory | read-only | none | trafficabilityReason, water-filled pore space, hail damage, frost offset | none | `observability.ts:495,706–710,896,2378–2444,639` | source-verified |
| Reachable | field work | `isTrafficable` gate or `trafficOverride` (priced mud wear/fuel) | — | — | — | — | `registry-work-orders.ts:1061`; `lat.md/invariants.md` | source-verified |
| Executed | `isTrafficable` / `soilTrafficabilityReason` | plant/fertilize/till/hire-contractor gates | refuses work on a blocked field with a reason | unchanged on refusal | `trafficabilityReason` in field status & work-order alert | none | `soil.ts:466,684–685`; `registry-work-order-planting.ts:886,1840`; `hire-contractor.ts:318–319` | source-verified |
| Effective | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` | `soilTrafficabilityReason` | above 0.85 available-water fraction the field is waterlogged/untrafficable | soil water state | published reason | — | `soil.ts:404,466` | source-verified |
| Effective | `waterStress` (soil.ts path) + live ET-deficit yield | agronomy / automation | `soil.ts#waterStress` drives automation moisture and `legacyWaterQuality` in the field quality read; **settlement** uses `etDeficitYieldFactor` over `WATER_STRESS_KY` | stand stress/quality | `waterStressKyStage`/`ky` in observation | yield effect | `soil.ts#waterStress` (used `automation.ts:599`, `agronomy.ts:1949`); `yield.ts:199,312`; `agronomy.ts:201–252` | source-verified |
| Executed | `updateSoilWithFlux` | agronomy field weather | water/nutrient movement | `field.soil` | soilWaterMm | — | `soil.ts:521`; `agronomy-field-weather.ts:319` | source-verified |
| Effective | `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa` | soil/Night loss accounting | price field losses; tile/organic matter modulate | loss state | advisory readouts | priced loss ledger | `soil.ts` (loss helpers); `lat.md/crops.md#Soil` | source-verified |
| Effective | frost-pocket / hail microclimate | field status / microclimate read | `frostPocketOffsetForProfile` offsets local min; `hailDamagePct` on stand | persisted microclimate profile/stand damage | `frostPocketOffsetC`, `hailDamagePct`, `hailReplantRecommended` | frost/hail kill gates read before work | `observability.ts:896,706–710,2773–2803`; `lat.md/crops.md#Planting timing and weather losses` | source-verified |
| Recoverable | blocked field | — | replant/tiliage resume after drain or traffic returns; `trafficOverride` priced | — | reason + enabling tool | mud wear/fuel cost | `registry-work-orders.ts#maybeActivateCropWorkOrder`; `lat.md/invariants.md` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `isTrafficable` / `soilTrafficabilityReason` exist and gate work | `soil.ts:466,684`; `registry-work-order-planting.ts:886,1840`; `hire-contractor.ts:318` | source-verified | Pass |
| `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` | `soil.ts:404` | source-verified | Pass |
| `waterStress` live soil.ts path vs legacy advisory | `soil.ts#waterStress` used at `automation.ts:599`/`agronomy.ts:1949`; `yield.ts:96,184` advisory alias | source-verified | Pass (docs match source) |
| `updateSoilWithFlux` reaches persisted soil | `soil.ts:521`; `agronomy-field-weather.ts:319` | source-verified | Pass |
| `erosionLossKgHaPerYear` / `phosphorusPotassiumRunoffKgHa` priced | `soil.ts` loss helpers; `lat.md/crops.md#Soil` | source-verified | Pass |
| Frost-pocket / hail microclimate read before work and published in `get_field_status` | `observability.ts:896,706–710` | source-verified | Pass |

## Findings

- None in this stage. Note: the live yield water-stress authority is the ET-deficit path (`WATER_STRESS_KY`/`etDeficitYieldFactor`), not the advisory `yield.ts#waterStressFactor` — the doc and source agree, so no drift finding.

## Resolved since prior audit

- `trafficOverride` is honoured with priced mud wear/fuel and a named reason; blocked active orders surface both `repair_machine` and `activate_work_order` recovery alerts (`lat.md/tools.md#Observations`; CHANGELOG extra-readiness wave) — not re-reported.
