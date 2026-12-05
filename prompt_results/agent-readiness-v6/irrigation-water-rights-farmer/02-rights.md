# Stage 2 — Rights (`buy_water_right`, `test_well`)

Horizon 365 days; seed/ruleset/scenario: not re-probed. Evidence: **source-verified**. (No public `acquireWaterRight` tool exists — it is the engine helper behind `buy_water_right`.)

## Evidence matrix

| Tool / schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `buy_water_right` (`M/A/E`) | `water.ts:246`; required args (fieldId, sourceId/source) in `registry.ts#REQUIRED_TOOL_ARGS` + `CROSSFIX_HANDLER_ARG_KEYS` in fallbacks | catalog `waterSourceById`; acres validated (0<acres≤field) then **ignored** (echoed `ignoredArgs:['acres']`); years 1..MAX; price = `annual_limit_ml×2500×years + max_flow_lpm×100×years + field.acres×1000` (handler-computed, safe-integer checked); cash gate; drought: `deliverableCapacityLpm<=0` → `SOURCE_UNAVAILABLE_DROUGHT` rejection; capacity regression vs `parityWellCapacityLpm` warns, rejects only if `allowCapacityRegression===false` | `acquireWaterRight` writes right (annualLimitMl from source, expires yearIndex+years, acres=field.acres) + well (reliable-flow capacity, efficiency 0.65, condition 100); tariff stamped on right | annual usedMl resets only via `normalizeWater` year rollover (see F27-02 for repurchase reset) | `state.water.rights/wells` (prior right/well for same field filtered out = replaced) | response: rightId/wellId/cost/limits/drought-adjusted capacity/parity basis | `land` debit / `cash` credit costCents once; NAV via land+cash | `src/farmbench/tools/registry/water.ts#buy_water_right` (246–443); `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#wellCapacityMm`, `#droughtSeverityForState` | source-verified | Partial (F27-02/04) |
| `test_well` (`M/A/E`) | `water.ts:448`; required wellId/fieldId alternatives | target `WELL-<fieldId>` fallback; `UNKNOWN_WELL` if absent; service fee `WELL_TEST_COST_CENTS` cash gate | well condition/test date improved | n/a | well record | response | service fee posting | `src/farmbench/tools/registry/water.ts#test_well` | source-verified | Pass |

## Notes

- Reliable-flow/drought math: design capacity persisted = `reliableFlowLpm` (drought cut applied transiently in `wellCapacityMm`: ×(1−severity×0.25), condition/100) — single authority shared by feasibility and settlement. Pass.
- **F27-02 (Medium):** repurchase replaces the field's right with `usedMl: 0` (`acquireWaterRight` filters by `permitId(field.id)` and constructs a fresh right). An agent that exhausts its annual ML can buy again mid-year and irrigate beyond the original annual cap (at full repurchase price). Renewal should carry usedMl or stack limits.
- **F27-04 (Low):** `acres` argument is validated then ignored (right always covers full field acres; cost always uses field acres) — disclosed via `ignoredArgs` but the schema invites a meaningless input. Capacity-regression acknowledgement is inverted: omission proceeds with a warning; only explicit `allowCapacityRegression:false` rejects.

## Verdict

**Partially functional.** Purchase pricing, drought rejection, and rights/well persistence are sound; annual-cap integrity on repurchase fails (F27-02).
