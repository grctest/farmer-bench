# Constraint 1 — Rights and feasibility

**Verdict: Partial.** Water rights and feasibility are fully visible and reachable through the public dispatcher and genuinely mutate state; the *economics and calibration* of the gate are wrong (mispriced acreage, hard-coded energy price) and a low-flow well makes ordinary passes infeasible by design.

## Intent (design docs)

- `lat.md/land-water.md#Water rights` — rights cap annual volume, well flow, and irrigation energy cost; `acquireWaterRight` grants rights, `checkIrrigationFeasibility` gates watering, `irrigationEnergyCostCents` prices pumping; defaults pin annual cap, well flow, pumping efficiency.
- `lat.md/land-water.md#Irrigation timing` — `wellCapacityMm` bounds delivery and `irrigationVolumeLitres` converts depth to volume; `irrigationStageWeight` scales demand by stage.
- `lat.md/tool-catalog.md#Info, compliance, and systems` — `waterToolEntries` (`buy_water_right`, `test_well`, `get_water_status`) are the water surface.
- `lat.md/catalog-domains.md#Water, sensors, and contracts` — water sources carry capacity, cost, and drought/reliability math.

## Reality traced in code

| Symbol | Location | Current behavior |
|---|---|---|
| `LITRES_PER_ACRE_MM`, `DEFAULT_ANNUAL_LIMIT_ML=25`, `DEFAULT_WELL_FLOW_LPM=3000`, `DEFAULT_ENERGY_KWH_PER_ML=1.8` | `src/farmbench/engine/water-rights.ts:28-43` | Defaults present and exported; catalog sources override when bought. |
| `normalizeWater` | `src/farmbench/engine/water-rights.ts:74-91` | **Now writes `lastIrrigationYearIndex: yearIndex` AND `lastIrrigationDay: water.lastIrrigationDay ?? day`** (lines 88-89). The optional-date invariant at `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:404-406,576-587` requires both-or-neither, so this is consistent. |
| `ensureFieldWater` / `parcelSupportsIrrigation` | `water-rights.ts:63-71,132-168` | Lazily creates a right+well only for `irrigation_pivot`/`home_yard` parcels; unlisted parcels return `undefined` → `NO_WATER_RIGHT`. |
| `acquireWaterRight` | `water-rights.ts:171-216` | Sets `right.acres = field.acres` (line 187) regardless of the acres the caller paid for; well capacity comes from `source.maxFlowLpm` (line 196). |
| `checkIrrigationFeasibility` | `water-rights.ts:277-357` | Returns `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED` with structured `data`; well cap subtracts today's already-pumped litres (lines 332-335). |
| `wellCapacityMm`, `irrigationVolumeLitres`, `irrigationEnergyCostCents` | `water-rights.ts:220-225,360-368,386-402` | Correct unit math; `irrigationEnergyCostCents` accepts a caller price but defaults to `DEFAULT_ELECTRICITY_CENTS_PER_KWH=12`. |
| `buy_water_right` | `src/farmbench/tools/registry/water.ts:59-141` | Charges `annual_limit_ml*2500*years + max_flow_lpm*100*years + acres*1000` (lines 88-92) from the **caller-supplied `acres`**, then calls `acquireWaterRight` (line 103), which grants all `field.acres`. No catalog `energy_cost_cents_per_kwh` is stored on the well. |
| Catalog sources | `src/farmbench/catalog/data/water/water.json` | `domestic_well`: 150 LPM, 25 ML/yr, 1.8 kWh/ML, 12¢/kWh. `river_surface_right`: 420 LPM, 80 ML/yr, 0.9 kWh/ML, 11¢/kWh. |
| `irrigate_field` feasibility call | `src/farmbench/tools/registry/field-work.ts:132-160` | Checks failed well/pump asset kinds first (`IRRIGATION_ASSET_FAILED`), then `checkIrrigationFeasibility` with the real clock day. |
| Dispatcher availability | `src/farmbench/tools/registry.ts#availableToolsForState:431-438` | Water tools declare no `available` predicate; `buy_water_right`, `test_well`, `irrigate_field` are phase `M/A/E`. |

## Runtime evidence (seed 1, no provider)

`probe-pure.ts`:

```
acquireWaterRight.right = {"id":"WR-F-001","sourceType":"well","acres":40,"annualLimitMl":25,"usedMl":0,"priorityYear":0,"expiresYearIndex":1}
acquireWaterRight.water-date = {"y":0,"d":7}
wellCapacityMm@40ac domestic150lpm = 1.3343690599226927
feasibility mm10@40ac = {"ok":false,"code":"WELL_CAPACITY_EXCEEDED","data":{"fieldId":"F-001","wellId":"WELL-F-001","remainingCapacityMm":1.3343690599226927,"requestedMm":10}}
feasibility mm1@40ac = {"ok":true,...,"capacityMm":1.3343690599226927,"remainingRightMm":154.44}
irrigationEnergyCostCents(1mm,40ac,12c) = 5
```

`probe-main.ts` (dispatcher):

```
AVAILABLE[morning] ["buy_water_right:true","test_well:true","get_water_status:true","irrigate_field:true",...]
buy_water_right => OK :: {"fieldId":"F-001","rightId":"WR-F-001","wellId":"WELL-F-001","years":1,"costCents":87500,"annualLimitMl":25,"capacityLpm":150}
AFTER buy water-date {"y":0,"d":1,"events":0}
GRANTED right.acres=[{"id":"WR-F-001","acres":40,"annualLimitMl":25}]
end_phase => OK
AFTER end_phase water-date {"y":0,"d":1,"events":0}
irrigate_field(mm=10) => WELL_CAPACITY_EXCEEDED :: {"remainingCapacityMm":1.3343690599226927,"requestedMm":10}
```

## What held / what did not

- **Held:** every water tool is registered, phase-visible, schema-addressable (`sourceId`, `acres`, `years`, `wellId`, `mm`, `field_id` are in the fallback/validation key sets at `src/farmbench/tools/input-schema-fallbacks.json` and `COMMON_TOOL_ARG_KEYS`), and produces real ledger/state mutations. The cross-relevance claim in `agent-readiness-v2/README.md:21`, `crops-only-farmer/findings-and-fixes.md#f-01`, `land-expansion-leasing-farmer/stage-5-water-and-infrastructure.md#what-is-broken-or-missing-now`, and `pure-tenant-farmer/findings-and-fixes.md#n2` that buying a right / irrigating crashes the next tick with `water.lastIrrigation date is invalid` **did not reproduce** — it is fixed in current code and confirmed at runtime. The `integrated-two-enterprise-farmer/findings-and-fixes.md:174` note that it is fixed is the accurate one.
- **Did not hold:** paying for 10 acres grants 40 (`acres` mispricing, recorded as v2 `LE-13`); a normal 10 mm pass on the domestic well is rejected, so the "buy a tight right and irrigate within it" strategy cannot use that source at scale; pumping energy at settlement uses hard-coded 11/10/12¢/kWh instead of the source's published rate (`water-rights.ts:852-857`); `NO_WATER_RIGHT`/`INSUFFICIENT_FUNDS` rejections do **not** name an enabling tool (only the `irrigate_run` → `irrigate_field` redirect does, via `src/farmbench/tools/registry-work-orders.ts:216-217`).

**Cross-classification:** *guarded* for reachability and truthful rejection codes; *partial* for pricing and feasibility calibration. See [findings-and-fixes.md](findings-and-fixes.md) F2/F3/F5.
