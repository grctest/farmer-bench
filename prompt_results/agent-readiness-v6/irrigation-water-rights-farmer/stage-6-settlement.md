# Stage 6 — Settlement

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `applyIrrigateCompletion`, `etDeficitYieldFactor`, `WATER_STRESS_KY`, `waterStress`, `isTrafficable`. | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | Irrigation completion plus `sell_spot` for the eventual graded lot. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | Completion writes soil water, ET/Ky yield effects, drainage/waterlogging, nutrient uptake and energy ledger entries. | Agronomy Night consumes persisted water; market Night applies the same moisture/quality/lien gates on sale. | `state.water.events`, `field.soil`, inventory lot quality, ledger. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`; `src/farmbench/engine/yield.ts#etDeficitYieldFactor`; `src/farmbench/engine/soil.ts#waterStress`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | Partially functional |

## Gate assessment

Source-verified: water reaches yield and lot quality through persisted state. F27-01 means the paid depth and effective depth diverge on zoned fields; no runtime yield probe was run.

## Findings touching this stage

- **F27-01 (High):** `settleVariableIrrigation` computes each zone `zoneMm = appliedMm * zoneAcres / totalAcres` and `effectiveMm = zoneMm * factor`. For two equal neutral-factor zones this yields half the ordered depth, while `applyIrrigateCompletion` charges rights (`volumeMl`) and pumping energy from the full `appliedMm`. Adding management zones therefore silently under-waters the crop relative to the paid amount, and the acreage-weighted result is not the mean factor.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
