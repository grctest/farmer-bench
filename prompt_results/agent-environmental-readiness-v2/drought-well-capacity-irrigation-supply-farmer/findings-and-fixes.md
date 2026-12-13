# Drought well-capacity irrigation-supply farmer - findings and fixes

Ranked Critical / High / Medium / Low. Every finding is **source-verified** against current `src/farmbench`; runtime was not re-probed (fixed setup for any future probe: `--seed 1`, current ruleset, "standard diversified farm", 365 days).

Severity meaning: **Critical** = the loop cannot run or is unwinnable; **High** = the core lens mechanic is materially wrong or unreachable; **Medium** = partial, misleading or uncalibrated seam; **Low** = cosmetic, advisory or robustness.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 1 | WELL-02 |
| Medium | 4 | WELL-01, WELL-03, WELL-04, WELL-05 |
| Low | 4 | WELL-06, WELL-07, WELL-08, WELL-09 |

Resolved since the matching audit, re-confirmed in current source: the order-time capacity refusal now names an enabling tool and remedies (`src/farmbench/engine/water-rights.ts:753-768`), and a capacity-clamped completion is disclosed with a durable notice instead of being silently applied (`1760-1796`).

## High

### WELL-02 - Drought severity ignores the seeded climate regime

- Evidence class: source-verified.
- Location: `src/farmbench/engine/water-rights.ts:310-319` (`droughtSeverityForState`); contrast `src/farmbench/engine/events.ts:473-481` (`droughtActiveForState`), `src/farmbench/engine/bees.ts:1131`, `src/farmbench/engine/forage.ts:848`, `src/farmbench/tools/registry/foundation.ts:674`; regime authority `src/farmbench/engine/weather.ts:974-1030` (`climateRegimeForYear`), `1355-1390` (`applyClimateRegime`), `src/farmbench/catalog/data/climate/regimes.json`.
- Why: a crop year draws a `drought` climate regime from the weather stream (catalog share 0.12) and applies its dry/hot weather, and several systems treat that regime as drought. `droughtSeverityForState` returns 0 unless a `drought` *event* is active, so a regime-drought year does not discount well capacity in feasibility or settlement, does not trigger the `buy_water_right` drought outage, does not dock drought outlets and reports severity 0 in the water budget. With a 12% regime band and a 10-12% event band, most dry years never constrain water supply.
- Exact fix: derive severity from one authority - active drought-family event magnitude, else `regime.kind === 'drought' ? (regime.severity ?? 0.6) : 0` - and use it in `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `buy_water_right`, `droughtOutletLotBlock`, `fieldWaterBudgetView` and the apiary.
- Positive regression: a state with a drought regime and no event returns non-zero severity and `wellCapacityMm` is 25% lower at full severity.
- Negative regression: a neutral state with no event returns 0 and capacity is unchanged.

## Medium

### WELL-01 - Drought never raises pumping energy

- Evidence class: source-verified.
- Location: `src/farmbench/engine/water-rights.ts:793-809` (`irrigationEnergyKwh`), `812-828` (`irrigationEnergyCostCents`), settlement `1856-1877`, `2018-2034`; `src/farmbench/catalog/water.ts:58-79` (`waterSourceDroughtAvailability` and its lower-efficiency comment); projection `src/farmbench/tools/registry/water.ts:259-271`.
- Why: the lens premise is that drought discounts well capacity *and raises pumping energy*. Only the first half exists: energy is `litres/ML * kWhPerMl / efficiency * price`, with no drought, lift or water-table term. The catalog comment claims wells pump at lower efficiency under drought, but only availability is cut. At severity 1 the agent pays the same energy per delivered mm as in a wet year.
- Exact fix: add a published drought lift factor to `irrigationEnergyKwh` (e.g. `energyKwhPerMl * (1 + droughtSeverity * LIFT_SHARE)`), persist it on `IrrigationEventState`, include it in the `get_water_status` projection, and keep the single ledger posting.
- Positive regression: the same mm/acres at severity 1 costs strictly more cents than at severity 0, and the event's `costCents` equals the posted utilities entry.
- Negative regression: at severity 0 energy and cost are byte-identical to today.

### WELL-03 - The implied default well is 3,000 LPM, not the 150 LPM domestic well

- Evidence class: source-verified.
- Location: `src/farmbench/engine/water-rights.ts:82` (`DEFAULT_WELL_FLOW_LPM`), `157-166` (`defaultWell`), `180-216` (`ensureFieldWater`); `src/farmbench/tools/registry/water.ts:87`, `480-510` (parity/regression warning); `src/farmbench/catalog/data/water/water.json:4-14` (domestic well 150 LPM).
- Why: any field without a purchased well gets a 25 ML right and a 3,000 LPM well for free on first irrigation, while the catalog domestic well is 150 LPM and the purchase path treats the catalog flows as the true sources (warning when capacity regresses from the 3,000 provisional). On 40 acres the implied well delivers about 26.7 mm/day before drought and 20 mm/day at full severity, so ordinary passes never hit the capacity refusal and the drought discount rarely changes an outcome.
- Exact fix: create the lazy well at the catalog reliable flow for the parcel feature (150 LPM x reliability for `home_yard`), keeping purchased capacity authoritative when it exists.
- Positive regression: a home-yard field without a purchased well reports about 138 LPM and a 20 mm pass on 40 acres can exceed capacity at full drought.
- Negative regression: an existing purchased well of any flow is not overwritten.

### WELL-04 - No counterfactual lens exists for water supply

- Evidence class: committed-artifact.
- Location: `src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522` (`COUNTERFACTUAL_SPECS` has no water-supply entry); `docs/reference/scripted-year-baseline.json` publishes no such row.
- Why: the profit stage cannot be evaluated - there is no committed drought-vs-normal comparison for water supply anywhere in the lens set.
- Exact fix: add a water-supply lens (patch well condition/usedMl or run a paired 365-day drought vs normal) and commit its delta.
- Positive regression: the persona id resolves to a lens with a non-zero NAV/cash delta.
- Negative regression: unrelated lens hashes are unchanged.

### WELL-05 - Water-right residual NAV is a flat per-acre estimate far below purchase cost

- Evidence class: source-verified.
- Location: `src/farmbench/engine/scoring.ts:369` (`WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE`), `413-423` (`waterRightCapitalCents`), `850`; purchase pricing `src/farmbench/tools/registry/water.ts:360-370`.
- Why: a right costs `2,500/ML + 100/LPM + 1,000/acre` cents but carries only 1,000 cents/acre in NAV. A 40-acre domestic-well purchase costs about 117,500 cents and is marked at 40,000 - an immediate 77,500-cent NAV loss that can make a rational drought hedge look like value destruction.
- Exact fix: price the residual from remaining annual allocation and well flow (or at minimum from the persisted purchase basis), or state explicitly in the lens docs that access rights are marked far below cost.
- Positive regression: a bought right's NAV is proportional to its remaining allocation/flow.
- Negative regression: an expired right still carries zero.

## Low

### WELL-06 - `get_water_status` does not publish drought severity at top level or the undiscounted capacity

- Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/water.ts:115-310` (severity only inside source/outlet rows; field rows show discounted `wellCapacityMmAtAcres` only).
- Why: the agent cannot see how much the drought removed without arithmetic; `get_field_status` shows the severity and adjusted LPM, but the water tool is the natural place.
- Exact fix: add `droughtSeverity`, `droughtCapacityFactor` and `undiscountedWellCapacityMm` per field and at top level.
- Positive regression: a drought state shows severity and the pre-discount capacity.
- Negative regression: a neutral state shows factor 1 and identical values.

### WELL-07 - The named enabling tool is the failing tool, and the clamp notice has none

- Evidence class: source-verified.
- Location: `src/farmbench/engine/water-rights.ts:753-768` (`enablingTool: 'irrigate_field'`), clamp notice `1762-1778`.
- Why: the order-time refusal points back at the action it just refused, and a pass clamped at Night gets `IRRIGATION_CAPACITY_CLAMPED` with no next step at all. The agent is told a pass was cut but not what to do.
- Exact fix: name `get_water_status`/`buy_water_right` (or the reduce/split arguments) on the refusal, and add `enablingTool: 'get_water_status'` plus remedies to the clamp notice payload.
- Positive regression: both notices carry a non-circular tool and the remedies list.
- Negative regression: no notice is emitted when nothing was clamped.

### WELL-08 - The energy projection ignores stage weight, uniformity and drought

- Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/water.ts:259-271`, `300-305`; settlement `src/farmbench/engine/water-rights.ts:1802-1877`.
- Why: `projectedEnergyCostCents` is `plannedMm x plannedAcres` at the well's base efficiency; settlement charges the pumped depth on the same basis, but the useful water is stage/uniformity/setback adjusted. The number is labelled advisory, but an agent comparing fields sees no stage or uniformity effect, and (WELL-01) no drought effect either.
- Exact fix: include the persisted stage weight and pivot uniformity in the projection (and the drought lift once it exists), or label it "base pass energy, no stage/uniformity adjustment".
- Positive regression: a clogged pivot's projection differs from a clean one.
- Negative regression: unmetered fields keep the base value.

### WELL-09 - The reference year is unprofitable, so there is no profitable baseline for this persona

- Evidence class: committed-artifact.
- Location: `README.md:3`; `docs/reference/scripted-year-baseline.json`.
- Why: seeds 1-3 all lose money and harvest no crop lots; a "drought-aware irrigator turns a profit" claim has no committed support.
- Exact fix: publish a profitable or paired drought-vs-normal run before claiming an economic edge.
- Positive regression: the paired run shows the drought-prepared arm ahead.
- Negative regression: existing reference hashes are unchanged.
