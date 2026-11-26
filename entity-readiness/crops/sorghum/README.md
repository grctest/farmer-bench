# Sorghum-field farmer — entity readiness audit (FarmBench)

Scope: the single catalog crop `sorghum` ("Sorghum (millet)") and only the systems it directly depends on (grain header, drying/bin, hired sprayer/combine capacity, grain buyers, and the corn comparison that defines its drought-hedge role).

## Verdict

- **Overall: Partially functional.** The end-to-end loop is source-wired from catalog identity through planting, GDD growth, harvest grading, graded sale, Night storage rot and scoring, but several defining sorghum claims are unobservable, generic, or inconsistent across sale outlets.
- **Technical support: Partially functional** — every stage has a live public-tool → handler → engine → settlement path; no stage is a pure notice or dead constant. Gaps are in observability, crop-specific parameterization, and outlet parity (see `findings-and-fixes.md`).
- **Economic viability: Not verifiable from this audit.** No dispatcher probe, model run, or test was executed. Source-derived parameters exist (450¢/bu catalog spot, 110 bu/ac ceiling, 1,300 GDD), but no fixed-seed 365-day sorghum NAV/cash result was produced, so neither a profitability claim nor a "sorghum beats corn on hot dry ground" claim is established.

## Persona parameters (fixed, recorded)

| Item | Value |
|---|---|
| Fixed seed | 3 (reference-profitable per `lat.md/agent-readiness.md`; **not** re-probed here) |
| Ruleset | `standard` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `src/farmbench/engine/scenario.ts#createScenario` (opening leased acres, loam field, foundation fleet) |
| Horizon | 365 days / 4 phases / 1,460 ticks (`src/farmbench/engine/clock.ts`, `src/farmbench/core/calendar.ts`) |
| Tool surface | `standard` registry, `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |

## Evidence classes used

- **source-verified** — read directly from current `src/` at `file:line`; includes source-derived arithmetic.
- **committed-artifact** — dated docs/reference values (README, CHANGELOG, `docs/reference/scripted-year-baseline.json`); not proof of today's runtime.
- **historical** — prior audit reports; used only to preserve IDs/probes, never for status.
- **runtime-probed** — none in this audit. Dispatcher probes were not authorized; no `bun test`, no full chain, no live provider.

Every claim below is **source-verified** unless explicitly labelled otherwise. "Runtime not re-probed" applies to all stages.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1 Identity, catalog, discovery | `stage-01-identity-catalog-discovery.md` | Partial |
| 2 Site and soil | `stage-02-site-and-soil.md` | Partial |
| 3 Nutrition | `stage-03-nutrition.md` | Partial |
| 4 Weather and climate | `stage-04-weather-and-climate.md` | Partial |
| 5 Management practices | `stage-05-management-practices.md` | Partial |
| 6 Planting calendar | `stage-06-planting-calendar.md` | Partial |
| 7 Growth and monitoring | `stage-07-growth-and-monitoring.md` | Partial |
| 8 Harvest timing | `stage-08-harvest-timing.md` | Partial |
| 9 Harvest execution and grading | `stage-09-harvest-execution-and-grading.md` | Partial |
| 10 Sale economics by grade | `stage-10-sale-economics-by-grade.md` | Partial |
| 11 Storage and spoilage-to-price | `stage-11-storage-and-spoilage-to-price.md` | Partial |
| 12 Unsellable and failed output | `stage-12-unsellable-and-failed-output.md` | Partial |
| 13 Profit, invariants, repeatability | `stage-13-profit-invariants-repeatability.md` | Partial |

## Findings summary

`findings-and-fixes.md`: **0 Critical / 3 High / 8 Medium / 1 Low**. Top findings: F-01 (implicit, unobservable drought-hedge fallback), F-02 (hardcoded 15.5% harvest grade vs sorghum bands), F-03 (severe-moisture gate not enforced by all sale outlets).

Verification methods and non-claims: `verification.md`.
