# Prompt: The nitrogen-MRTN steward farmer

Audit report for `prompts/scenario-prompts/29-nitrogen-mrtn-steward-farmer.md`, re-derived from current source on 2026-12-29. `prior/` and `probes/` (if present) were left untouched.

## Overall verdict (post-remediation, 2026-12-31)

**Fully functional** — every open finding in [findings-and-fixes.md](findings-and-fixes.md) (N29-R1, V29-04, N29-M1, N29-M2, N29-L1) is implemented and covered by targeted regression tests. The nitrogen-MRTN readout, fall-nitrogen plan, legume/cover credits, crop-year-scoped manure credit and published credit bands are all reachable through the public tool surface and agree with the fertilizer work-order builder.

### Technical support

- **Fully functional** (source-verified and regression-tested). The MRTN readout now accepts and publishes the fall-adjusted N rate (`fallAdjustedLbNPerAcre`, `fallAssessment`), accepts alfalfa stand quality and cover-crop termination inputs, publishes the soybean/alfalfa credit bands, and shares the exact 30-day-half-life nitrate credit with `createFertilizerWorkOrder`. The order builder derives the fall plan from state and threads it into the credited recommendation. Recorded manure credit is now scoped to the current crop year.
- The `get_corn_mrtn_n_rate_band` / `fertilise_field` fall-plan seam is explicit: readout honours a supplied plan; `fertilise_field` rejects a caller-supplied `fallPlan` object with `unsupportedArgs` (it builds its own plan from state).

### Economic result

- **Not re-probed / not established.** No fixed-seed 365-day dispatcher run was executed. The technical defects that blocked the fertility-math loop are fixed and covered by focused dispatcher tests, but no claim is made that a full nitrogen-steward season is profitable. Generic reference profitability is not evidence for this persona.

## Pre-remediation snapshot (2026-12-29) — original audit evidence

The sections below preserve the original audit as recorded on 2026-12-29; their "partial" verdicts describe the tree before remediation.

## Overall verdict

**Partially functional** — the nitrogen-MRTN readout is registered and reachable, and the engine's nutrient math (uptake, timing, export, mass balance) is live. Two advertised fertility-math capabilities are still broken or unreachable end-to-end:

1. **High — N29-R1 (fall-adjusted N rate unreachable).** No caller builds a `FallNitrogenPlan`, so `cornNitrogenRecommendation`'s `fallPlan` input and its `fallAdjustedLbNPerAcre` output are dead. The `fallPlan` key is accepted by the `fertilise_field` fallback schema and silently ignored by the handler (not read, not echoed).
2. **Medium — V29-04 (readout vs. builder nitrate credit mismatch).** `get_corn_mrtn_n_rate_band` calls `soilTestNitrateCredit(..., field.cropStand !== undefined)` (growing-stand aware), while `createFertilizerWorkOrder` calls `soilTestNitrateCredit(..., false)` and then always applies `nitrateCreditDecay`. When no crop stand exists (the pre-plant planning window) the tool reports a higher credit than the order builder uses, so the agent cannot reproduce the credited rate it is held to.

Additional material gaps: the `SOYBEAN_NITROGEN_CREDIT_BAND` and `ALFALFA_NITROGEN_CREDIT_BANDS` constants are declared only (no callers); cereal-rye immobilization and alfalfa stand-quality credits are only reachable through direct engine calls (no public tool admits the inputs); and the recorded manure credit is summed across all years with no crop-year filter.

### Technical support

- **Partially functional** (source-verified). Exposed/reachable: `get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance`, `soil_test`, `order_input`, `fertilise_field`, `apply_lime`, `harvest_field`, `apply_manure`, and the observation reads are registered, provider-visible and phase-`*` / `M/A/E` gated correctly; fertilizer and lime handlers post double-entry ledger entries and settle through `applyCropNutrientUptake` / `settleCropNutrientsAtHarvest`. Failing gates: Effective (fall rate, public-tool reachability of rye/alfalfa credits, readout/builder credit parity) and Repeatable (unscoped manure credit across cycles). No runtime dispatcher probe was authorized or executed.

### Economic result

- **Not re-probed / not established.** No fixed-seed 365-day dispatcher run was executed (no operator authorization). Source arithmetic can show the fall-rate and credit-parity defects; it cannot establish that a full nitrogen-steward season is profitable. Generic reference profitability is not evidence for this persona.

## Fixed persona configuration (recorded for any evidence used)

All findings below are source-verified against the current tree. The scenario library has no dedicated nitrogen-MRTN persona, so the closest fixed-seed opening is recorded for any future authorized probe:

| Parameter | Value |
|---|---|
| Seed | `scenario-crops-only` (from `src/farmbench/runner/scenario-library.ts#SCENARIOS`, id `crops-only-year`) |
| Ruleset | `standard` (no custom rules; difficulty default `standard`) |
| Opening scenario | `crops-only-year` — two-field corn/soybean calendar without livestock (`driverId: 'crops_only'`, `days: 365`) |
| Horizon | 365 days = 1,460 ticks (4 phases/day; interactive phases M/A/E/R) |
| Runtime probe | **not performed** (source-only; no public-dispatcher probe) |

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` in this pass (all material technical claims).
- `committed-artifact` — not used as proof of current behaviour.
- `runtime-probed` — **none** (no probe authorized).
- `historical` — prior finding IDs (N29-R1, V29-04) retained as leads only; re-derived from source above.

## Stage verdicts (post-remediation, 2026-12-31)

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional (source-verified) — reads expose N/P/K, nitrate, pH, lime, fluxes and test history |
| 2. Guidance | [02-guidance.md](02-guidance.md) | Fully functional — MRTN live; fall-adjusted rate, rye/alfalfa inputs, published credit bands, and readout/builder credit parity fixed |
| 3. Application | [03-application.md](03-application.md) | Fully functional — soil test / order / fertilise / lime live; fall plan honoured by readout and rejected on `fertilise_field` caller object |
| 4. Timing | [04-timing.md](04-timing.md) | Fully functional — fall gate and retention live at order time; fall-adjusted rate now reachable and returned |
| 5. Uptake & export | [05-uptake-and-export.md](05-uptake-and-export.md) | Fully functional (source-verified) — beta uptake, N sufficiency → quality, capped export |
| 6. Manure overlap | [06-manure-overlap.md](06-manure-overlap.md) | Fully functional (where reachable) — herd-gated as recorded; manure credit now crop-year scoped |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable — technical support fully functional; persona economics not re-probed |

## Pre-remediation snapshot (2026-12-29) — stage verdicts

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional (source-verified) — reads expose N/P/K, nitrate, pH, lime, fluxes and test history |
| 2. Guidance | [02-guidance.md](02-guidance.md) | Partially functional — MRTN live, rye/alfalfa inputs unreachable, credit-parity defect |
| 3. Application | [03-application.md](03-application.md) | Partially functional — soil test / order / fertilise / lime live; fall plan input ignored |
| 4. Timing | [04-timing.md](04-timing.md) | Partially functional — fall gate and retention live at order time; fall-adjusted rate dead |
| 5. Uptake & export | [05-uptake-and-export.md](05-uptake-and-export.md) | Fully functional (source-verified) — beta uptake, N sufficiency → quality, capped export |
| 6. Manure overlap | [06-manure-overlap.md](06-manure-overlap.md) | Partially functional — herd-gated, live on reachable openings; credit not year-scoped |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable — technical support partial, economics not re-probed |

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios
- [verification.md](verification.md) — anchor/symbol verification matrix and method
- [01-orientation.md](01-orientation.md)
- [02-guidance.md](02-guidance.md)
- [03-application.md](03-application.md)
- [04-timing.md](04-timing.md)
- [05-uptake-and-export.md](05-uptake-and-export.md)
- [06-manure-overlap.md](06-manure-overlap.md)
- [07-profit.md](07-profit.md)

## Method

- Source-first: started at `TOOL_REGISTRY`, followed `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys` and `invokeTool`, then traced handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
- Evidence class `source-verified` for every claim in this pass; runtime behaviour was **not** re-probed.
- Scope guardrails honoured: no livestock enterprise audit (only the manure overlap reachable from a crop frontier), no tillage/pest/irrigation hardware or marketing audit except where a nutrient decision changes them.
- No `src/`, tests, catalogs, config or `lat.md/` files were modified.
