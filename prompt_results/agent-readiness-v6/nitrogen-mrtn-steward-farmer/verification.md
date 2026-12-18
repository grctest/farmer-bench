# Verification

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed. This is a source-only audit.

## What was done

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`, giving the nutrient, crop, weather, scheduler, tool, state and scoring docs a full read and sampling the peripheral pages. `plans/` and `deferred/` were not read.
2. Re-derived the persona loop from current source, starting at the registry entries and following handler -> engine -> persisted state -> observation/ledger.
3. Checked every named helper in the prompt for live callers with `rg`, and checked the constants/tables behind them.

## Source files traced (read-only)

- Tools: `src/farmbench/tools/registry/observe.ts`, `observability.ts`, `field-work.ts`, `inputs.ts`, `manure.ts`, `registry-work-orders.ts`, `registry-work-order-lime.ts`, `registry.ts`
- Planning/validation: `src/farmbench/tools/work-order-planning.ts`, `input-schema-fallbacks.ts`, `src/farmbench/runner/tool-validation.ts` (via docs), `registry-types.ts`
- Nutrient engine: `nutrient-recommendations.ts`, `nutrient-timing.ts`, `nutrient-demand.ts`, `fertilizer.ts`, `crop-nutrients.ts`, `soil.ts`, `soil-test.ts`, `manure-application.ts`, `crop-operations.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `agronomy.ts`, `strip-trials.ts`, `finance-system.ts`
- State/score/scenario: `state/invariants.ts` (via docs), `scoring.ts`, `scenario.ts`, `state/opening-scenarios.ts`, `field-history.ts`, `input-market.ts`
- Catalog: `src/farmbench/catalog/data/equipment.json`, `products/fertilizer.json`, `products/soil_amendment.json`, `crops/*.json`

## What was deliberately not run

- No `bun test`, no full `check` chain, no `tsc` gate.
- No live model provider and no dispatcher probe (not authorized).
- No source, test, catalog, configuration or `lat.md/` file was modified; this audit only wrote into `prompt_results/agent-readiness-v6/nitrogen-mrtn-steward-farmer/`.

## Evidence classes

- **source-verified:** the claim comes from reading current source (or catalog data) in this tree, with the file/symbol cited.
- **committed-artifact:** checked-in artifacts (e.g. golden/reference data) - none was needed to establish a finding here; no prior agent-readiness report was used to establish status.
- **runtime-probed:** none.
- **historical:** the prompt's own open-finding notes (N29-R1, V29-04) were treated as leads and re-derived from source; both were confirmed.

## Confidence and limits

- The registry cannot contain a duplicate tool: `src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws at module load. So "exactly one registry entry" is source-verified structurally.
- Opening-state and rotation reachability conclusions are derived from `src/farmbench/engine/scenario.ts#buildStartingState` (one 40-acre field, empty history).
- No runtime claim is made: dispatcher success, a 365-day terminal state, profitability, and invariant survival across the year boundary are not asserted. Arithmetic findings (e.g. the manure credit overstatement) are mathematical consequences of source constants, not dispatcher probes.
- The economic discussion in `07-profit.md` is structural only. Seed-1 or reference-farm profitability was not assumed to transfer to this persona.

## Reproduce the checks

All checks are read-only shell reads from the repository root, for example:

```
rg -n "fallNitrogenAssessmentFromState|fallPlan" src/farmbench
rg -n "SOYBEAN_NITROGEN_CREDIT_BAND|ALFALFA_NITROGEN_CREDIT_BANDS" src tests
rg -n "settleSoilTestNitrateCredits\\(" src/farmbench
rg -n "withFieldHistory" src/farmbench/engine
```

Each finding in `findings-and-fixes.md` names the exact source location to re-read.
