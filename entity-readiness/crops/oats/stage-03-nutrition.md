# Stage 3 — Nutrition: good and bad

Stage verdict: **Partially functional**. N/P/K uptake and harvest export are real and persisting; the advertised 60 lb/ac small-grain recommendation is not the live demand, and `nitrogenStressFactor` has no caller.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `fertilizerNutrientApplication` converts product rates to N/P/K | source-verified | `engine/fertilizer.ts#fertilizerNutrientApplication` (design map `lat.md/crops.md:41`) | Pass |
| Oats uptake shape + beta peak live | source-verified | `nutrient-demand.ts:70-74` (`cropUptakeShapes.oats`), `:475` `cumulativeBetaUptake`, `:541` `betaUptakePeak` | Pass |
| `applyCropNutrientUptake` moves N/P/K each tick | source-verified | `crop-nutrients.ts:165-287`; called `agronomy.ts:752-763` | Pass |
| `settleCropNutrientsAtHarvest` debits soil at harvest, pool-capped | source-verified | `crop-nutrients.ts:290-345`; called `crop-completion.ts:873-879` | Pass |
| Low N sufficiency lowers quality | source-verified | `crop-nutrients.ts:188-235,268-286` (Liebig min); `agronomy.ts:1301-1303` | Pass |
| `nitrogenStressFactor` falls with low sufficiency and is live | source-verified | `yield.ts:97-104` defined; zero callers outside public exports | **Fail** (OAT-03) |
| 60 lb/ac reference is the live recommendation | source-verified | `crops/oats.json:103`; only reader `catalog/economics.ts:127-135` (seed cost), not agronomy | **Fail** (OAT-03) |
| Live oats demand is an independent constant | source-verified | `nutrient-demand.ts:156-162` = 99 kg N/ha at 100 bu/ac (~88 lb/ac) | Partial / defect |
| Fall N on wet ground: denitrification / leaching | source-verified | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention` (design map `lat.md/land-water.md:31`, `nutrient-herd-detail.md:23`) | Pass (generic, not oats-keyed) |
| Lime corrects pH | source-verified | `soil.ts#applyLime`; harvest reads `limeStaleStatus` in `crop-completion.ts:926-946` | Pass |
| 32 lb/bu drives grain export bushel accounting | source-verified | `nutrient-demand.ts:237-267,388-415` uses per-bushel removal rates; no heavy-grain default leaks | Pass |

## Full trace

1. **Public tool / action + exact schema.** `fertilise_field` (generated closed schema; required alternatives `field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc`, plus `growth_stage_at_application`, `incorporation_planned`, `machine_id`, `operator`) — `tools/registry.ts:272-276`, `tools/registry/field-work.ts:348-357`; `apply_lime` (`tonsPerAcre`, `product_id`) — `field-work.ts:362-370`; `soil_test` — `field-work.ts:632`.
2. **Registration / availability predicate.** `fieldWorkToolEntries` at `tools/registry.ts:134`; `REQUIRED_TOOL_ARGS.fertilise_field` at `tools/registry.ts:272-276` drives closed validation; `availableToolsForState` (`:498-517`) applies phase/domain gates.
3. **Handler.** `createFertilizerWorkOrder` (`tools/registry-work-orders.ts`) validates product in inventory and effect kind `fertilize_soil`; `createLimeWorkOrder` (`registry-work-order-lime.ts`); no caller price is accepted.
4. **Engine mutation.** `applyCropNutrientUptake` debits soil pools and returns `nutrientQuality` (Liebig min × burn × fruit-set) — `crop-nutrients.ts:165-287`; agronomy folds it into `nutrientQuality` at `agronomy.ts:1301-1303`; `settleCropNutrientsAtHarvest` caps export at `Math.min(extraExport, soil pool)` — `crop-nutrients.ts:325-339`.
5. **Scheduler / Night caller.** Work orders bind a machine/operator or stay `proposed` (`maybeActivateCropWorkOrder` — `lat.md/tool-domains.md:29`); agronomy runs each phase with `cropGdd` (`agronomy.ts:711-721,752-763`); `advanceFieldCrop` writes cumulative stand uptake (`crop-completion.ts:1549-1558`); `runTick` invokes `agronomy` after `scheduler` (`tick.ts:26-43,99-101`).
6. **Persisted state + invariants.** `SoilState.nitrogenKgHa/nitrateNitrogenKgHa/phosphorusKgHa/potassiumKgHa`, `cropStand.soilNutrientUptakeKgHa`; `state/invariants.ts:270` checks fertilizer application quantity = acres×rate; `:967-975` checks non-negative safe quantities.
7. **Observation / alert.** `projectFieldBlocks` publishes `soilNitrateKgHa`, `nitrogenProcessFlux`, `nutrientUptakeKgHa` (`observe-views.ts:1300-1388,1549-1557`); `get_malting_n_guidance` is barley-only (`observability.ts:883-899`), no small-grain N guidance tool.
8. **Ledger / NAV settlement.** Fertilizer and lime purchases post through `postLedgerEntry` and reduce cash; soil N/P/K adjustments feed NAV per `lat.md/land-water.md:55` (committed design doc); no runtime re-probe.
9. **Exact source symbols.** `crop-nutrients.ts:165` `applyCropNutrientUptake`, `:290` `settleCropNutrientsAtHarvest`; `nutrient-demand.ts:70` oats shapes, `:156` oats baseline, `:262` oats removals, `:475` `cumulativeBetaUptake`, `:541` `betaUptakePeak`; `yield.ts:97` `nitrogenStressFactor`; `catalog/economics.ts:127` seed-cost-only reader; `agronomy.ts:752,1301`.
10. **Evidence class.** `source-verified`; design-doc links to N settlement are `committed-artifact`.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Fertilizer/lime tools registered once. |
| Reachable | Pass | Inventory + cash gates, explicit recovery codes. |
| Executed | Pass | Uptake and export mutate persisted state. |
| Effective | Partial | N/P/K and quality move; 60 lb/ac recommendation dead (OAT-03). |
| Observable + recoverable | Pass | Soil and uptake reads published. |
| Settled + durable | Pass | Pool-capped export and invariants source-verified. |
| Repeatable + economical | Pass | Generic timing/fall-N gates; no oats-specific adverse path missing. |

**Findings:** OAT-03, OAT-14.
