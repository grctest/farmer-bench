# Stage 2 — Rights

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days · **evidence class: source-verified**. The prompt's instruction "do not describe this as an `acquireWaterRight` public tool" is honoured: the public tool is `buy_water_right`; `acquireWaterRight` is the engine helper it calls.

**Stage verdict: Fully functional.** Rights and wells are acquired with catalog-derived price/capacity, balanced ledger posting, annual-cap carry-over and NAV residual. One defense-in-depth gap (F27-06) exists in the pure feasibility helper.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / invariant | Ledger/NAV | Evidence class |
|---|---|---|---|---|---|---|
| Buy right + well, catalog price | `buy_water_right` (`action: 'buy_water_right'`), phase `M/A/E` | `water.ts#waterToolEntries` order 104 (L315–517); required alternatives `[['fieldId','field_id'],['sourceId','source_id','source']]` (`registry.ts#REQUIRED_TOOL_ARGS` L558–561); no placeholder/available gate | `water.ts:324–514` → `water-rights.ts#acquireWaterRight` (L302–357); ledger `land` debit / `cash` credit (water.ts L462–470) | `water.rights[]` id `WR-<fieldId>` (L175–177), `water.wells[]` id `WELL-<fieldId>` (L180–182); invariants `assertWater` (invariants-sensing-marketing-water.ts L362–407) | `land`/`cash` balanced; `waterRightCapitalCents` (scoring.ts L390–403) at 1,000c/acre | source-verified |
| Annual cap cannot be reset by re-buy | same | — | `acquireWaterRight` sets `usedMl = min(priorRight?.usedMl ?? 0, source.annualLimitMl)` (L330) | `usedMl <= annualLimitMl` invariant (L370) | — | source-verified |
| Drought / parity / regression acknowledgement | same | `allowCapacityRegression` alias in `TOOL_ARG_KEYS_BY_NAME` (L91 overlay) | `waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `waterSourceDailyCapacityLpm` (water.ts L394–425); `parityWellCapacityLpm` (L426) | capacity derived from catalog reliability, not caller | — | source-verified |
| Well condition / service | `test_well` (`action: 'test_well'`), phase `M/A/E` | order 105 (water.ts L518–712); required `[['wellId','well_id','fieldId','field_id']]` (registry.ts L562) | Fixed `WELL_TEST_COST_CENTS = 25_000` (water.ts L39); ledger L553–564 | well `condition`, `lastTestYearIndex/Day` persisted; bounded by `assertWater` (L392–404) | balanced posting | source-verified |
| Setbacks recorded | `set_field_setbacks`, phase `M/A/E` | water.ts L593–712 (order 105.2) | `withFieldSetbacks` → `boundedFieldSetback` (water-rights.ts L1496–1532) | `distanceToWaterM/WellM/HouseM` bounded [0,1000] | none | source-verified |
| Feasibility gates watering | internal `checkIrrigationFeasibility` | called by `field-work-irrigation-gates.ts#assertIrrigationOrderGates` (L64–75) and `observe-alerts.ts:3821` | code order: burst → no right → saturated → below wilting → acreage → annual right → well capacity (water-rights.ts L718–859) | no mutation in helper | — | source-verified |

## Complete trace

1. `buy_water_right` validates `fieldId` (L326–331), resolves `sourceId` from `context.catalog.water` (L332–338 — unknown source → `UNKNOWN_SOURCE`), bounds `acres` to `(0, field.acres]` (L339–346, caller acres echoed as ignored at L362) and `years` to `MAX_WATER_RIGHT_YEARS = 10` (L347–359, water.ts L48).
2. Price is **handler-computed, catalog-derived**: `round(source.annual_limit_ml * 2_500 * years + source.max_flow_lpm * 100 * years + field.acres * 1_000)` (L368–372); no caller price/limit passes. Insufficient cash → `INSUFFICIENT_FUNDS` + `borrow_operating_line` (L383–393). Drought-unavailable source → hard rejection `SOURCE_UNAVAILABLE_DROUGHT` (L394–424).
3. `acquireWaterRight` (water-rights.ts L302–357) creates the right with `priorityYear = yearIndex`, `expiresYearIndex = yearIndex + max(1, years)`, and a well at `DEFAULT_PUMP_EFFICIENCY = 0.65`, `condition: 100`, catalog `energyKwhPerMl`. The tool stamps the catalog tariff on the right (water.ts L452–461) and posts the balanced ledger + cash (L462–480).
4. **Reachability**: correct agent can arrive — `parityWellCapacityLpm` compares against a catalog-derived baseline so a domestic well on `home_yard` is not a spurious regression (lat.md/land-water.md L33); `allowCapacityRegression:false` refuses a downgrade (water.ts L428–442), `true` accepts it and suppresses the warning (L497–512).
5. **Settlement/durability**: right IDs and wells are deduped on replace (L345–352); `assertWater` enforces unique IDs, positive well capacity and `usedMl <= annualLimitMl`; NAV counts rights at a flat residual (`WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE = 1_000`, scoring.ts L346) with expired rights at zero (L390–403). **Wells are not a separate NAV bucket** (grep of `scoring.ts` finds no `well` identifier) — note for the profit stage, not a blocker.
6. `test_well` and `set_field_setbacks` post/record through the same persisted state; `setVariableIrrigation` is *not* a rights tool (its public name is `set_variable_irrigation`, see stage 4).

## Findings at this stage

- **F27-06 [Medium]** — `IrrigationFeasibilityInput.droughtSeverity` is caller-controlled in the pure helper (`water-rights.ts:689`, used at `:828` as `clamp(input.droughtSeverity ?? 0, 0, 1)`); a direct caller can zero the drought capacity cut. Both public callers pass `droughtSeverityForState(state)` (`field-work-irrigation-gates.ts:73`, `observe-alerts.ts:3831`), so the persona's public path is safe — this is a defense-in-depth gap, not a demonstrated public exploit.
- Source-verified no defect: caller `acres`, `energyCostCentsPerKwh`, `assertedGrade`/`assertedPrice` are echoed as ignored (`water.ts:361–367`, `water-rights.ts#WATER_OUTLET_OVERRIDE_KEYS` L410–423).
