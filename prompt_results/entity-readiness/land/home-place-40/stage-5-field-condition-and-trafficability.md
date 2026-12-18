# Stage 5 — Field condition and trafficability (`home_place_40`)

Verdict: **Fully functional**. Trafficability, waterlogging, erosion, P/K runoff, frost-pocket and hail reads all exist, gate work or publish in `get_field_status`, and are driven by persisted soil/weather state. Evidence: **source-verified**. Runtime **not re-probed** (seed 1, standard opening, 365 days).

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Reachable | `isTrafficable` before work | no tool gate of its own | work-order creation | refuses/queues when `soilTrafficabilityReason !== 'trafficable'` unless `trafficOverride` | `src/farmbench/engine/agronomy.ts` blocks GDD accrual on untrafficable seedbed; `hire_contractor` till refuses; coop tillage refuses | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and a WFPS cap; frozen below 2 °C | `get_field_status.trafficabilityReason` | a traffic override prices mud wear/fuel | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Executed | daily water flux | agronomy tick | `updateSoilWithFlux` | infiltration (texture-limited), runoff, drainage, ET, ponding, tile drainage; returns water and nutrient flux + N process flux | called from the agronomy system every phase tick | `assertSoilState` after each write | water mm, WFPS, pond depth | nutrient loss to leaching/denitrification priced through yield | `soil.ts#updateSoilWithFlux` | source-verified |
| Effective | erosion | `get_erosion_status` (`observe`) | `erosionLossKgHaPerYear` | persists `field.erosionLossKgHa` in agronomy; tillage policy multiplies it | agronomy pass | bounded by residue/cover/slope inputs | status publishes `erosionLossKgHa`, P/K runoff, waterway sediment | erosion feeds long-run soil quality | `soil.ts#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa` | source-verified |
| Effective | water stress | no gate | `waterStress` (soil) | 0..1 available-water deficit index | read-only | — | `get_field_status` uses it only for a sorghum stand lacking `etDeficitFactor`; settlement uses the ET-deficit path (`src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `#WATER_STRESS_KY`) | the readout also publishes `etDeficitFactor`, `waterStressKy` and `etDemandMm` | `src/farmbench/engine/soil.ts#waterStress` | source-verified |
| Effective | microclimate | `get_field_microclimate` (`observe`) | `frostPocketOffsetForProfile`, hail multiplier, smoke/lightning verdict | opening `microclimate` from `microclimateForIdentity` | weather resolution per field | bounded profile in `FieldState` | status publishes frost-escape projection and `hailDamagePct` | hail damage prices harvest yield | `src/farmbench/engine/weather.ts#microclimateForIdentity`; `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |

## Notes

- `soil.ts#waterStress` is a narrow fallback/readout, not the settlement authority: the live yield water-stress path is the stage-weighted ET-deficit in `yield.ts` (documented in `lat.md/crops.md`). Both values are published, so an agent can see they are different models.
- Trafficability is read before committing work in three independent paths (work-order creation with a priced override, GDD accrual, contractor/coop tillage), and the reason string is published. No finding.
