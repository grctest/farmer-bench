# Verification and limits — irrigation window, stage weights and energy

## What was checked (source-first)

Read first, as required: all relevant non-test `lat.md/*.md` docs (`land-water.md`, `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus the rest of the focused set), root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish status.

Source files read/traced (current tree):
- `src/farmbench/catalog/water.ts` (`#loadWaterCatalog`, `#waterSourceDroughtAvailability`, `#waterSourceCostCents`, `#waterSourceDailyCapacityLpm`, `#selectWaterSource`) and `catalog/data/water/water.json` (exactly two sources: `domestic_well` well/150 LPM/25 ML/1.8 kWh per ML/12 ¢; `river_surface_right` surface/420 LPM/80 ML/0.9 kWh per ML/11 ¢, reliability 92%/75%).
- `src/farmbench/engine/water-rights.ts` (all named symbols: stage weights/window, volume/energy/tariff, feasibility codes, right acquisition/defaults, hazards, setbacks, VRI caller-input handling, settlement, budget view, priority advisory, frost guard).
- `src/farmbench/engine/weather.ts#cropCoefficient`, `#CROP_COEFFICIENT_STAGE_BANDS`; `engine/soil.ts#waterStress`; `engine/yield.ts#waterStressFactor` (advisory); `engine/agronomy.ts#etWaterQualityCounterfactual`, `#etWaterQualityFactor`, live water-stress caller.
- `src/farmbench/engine/water-operations.ts` (`#advanceWaterOpsNight`, `#setDrainageOutlet`, `#frostHarvestGateForField`, `#waterOpsAlerts`; Night caller `engine/labor-system.ts:546`).
- `src/farmbench/engine/tile-drainage.ts` (`#tileDrainageForSoilWater`, `#effectiveDrainageCoefficientMmPerDay`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain`, `#setOutletBlocked`), `engine/agronomy-field-weather.ts:312`, `engine/soil.ts` drainage write.
- `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#WATER_REJECTION_SENTENCES`, `#waterRejectionEnablingTool`; `engine/observe.ts`, `tools/registry/observability.ts:635` (`get_field_status` → `fieldWaterBudgetView`).
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `engine/state/invariants-sensing-marketing-water.ts#assertWater`, `engine/crop-completion.ts:1769–1773`.
- `src/farmbench/tools/registry/water.ts#waterToolEntries`, `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `tools/registry/field-work.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/water-operations.ts`, `tools/registry/infrastructure.ts#repair_burst_pipe`, `tools/registry/community.ts`, `tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts` (via docs), `engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`.

Call-graph checks: `grep` for every named helper confirmed a live caller or confirmed advisory/no-caller status. Registry checks: each water tool name occurs exactly once; duplicate names are asserted impossible at construction (`registry.ts:908–917`); placeholder/agentSafe filtering (`#isAgentAdmitted`) and phase/state gates (`#availableToolsForState`) were verified. Schema checks: required-argument alternatives for `buy_water_right`/`irrigate_field` and alias normalization (`#normalizeToolArgKeys`) were verified through `registry.ts` and `input-schema-fallbacks.ts`.

## Not run

- No `bun test`, `npm test`, check chain, CI or test harness of any kind (operator prohibition).
- No live model provider / LLM API invocation.
- No fixed-seed dispatcher probe (no explicit operator authorization). Runtime behavior was **not re-probed**; no claim in this report asserts dispatcher success. Persona record remains declared only: seed `1`, default ruleset, `standard` opening, 365-day horizon.
- No committed artifact (manifest, golden, reference-year JSON) was used as proof that today's source behaves identically; prior reports were read only as historical leads.

## Evidence classes used

| Class | Use in this report |
|---|---|
| source-verified | All stage verdicts, arithmetic, call graph, registry/schema checks and all four findings |
| committed-artifact | none |
| runtime-probed | none (explicitly skipped) |
| historical | Prompt notes IEW-01/02/03, WF-01/02, RESOLVED-5/6; prior report finding IDs — all cross-checked against source before being labelled resolved/open |

## Confidence and limits

- High confidence on all formulas, constants, codes and call-graph claims (direct symbol reads).
- High confidence on the two Medium findings (IEW-01, WATER-A) and the two Low findings (IEW-02, WF-01).
- Economic viability is **Not verifiable** without an authorized seeded 365-day run; source arithmetic only shows energy is negligible and that a right purchase is ~30–400× a whole season's energy bill.
- A source-only audit can establish a defect or an impossibility but cannot prove that a dispatcher path succeeds; no such claim is made here.
- No file outside `prompt_results/entity-readiness/water/irrigation-window-and-energy/` was written.
