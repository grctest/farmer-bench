# Verification record — honey farmer (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 (published reference only). **Ruleset:** `standard`. **Opening scenario:** scripted crop-and-layer. **Horizon:** 365 days. No apiary-only driver run.
- **Dispatcher probe:** none (not authorized). Runtime marked **not re-probed**.

## Evidence classes
- **source-verified** — every finding and verified-working claim re-derived from current `src/`/`lat.md/` this re-run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `README.md` NAVs.
- **runtime-probed** — none. **historical** — prior HNY ids retained as leads only.

## Re-verification log
- HNY-01 economics → no apiary-only driver/band; still open.
- HNY-02 advisory extraction → **NOW FIXED**: `registry-livestock-bees-actions.ts:1333,1386` carry `mintsLot: false` + `enablingTool`; evening gate at `registry-apiary-harvest.ts:68-72`.
- HNY-03 grade/standing alias → no `get_honey_grade`/`get_buyer_standing`; `ignoredArgs` echo present; still open (partial).
- HNY-04 capacity projection → resolved (prior wave, re-confirmed `registry-livestock-bees.ts:87,173`).
- HNY-05 settlement kind → resolved (prior wave, re-confirmed `registry-apiary-contracts.ts:227`, `bees.ts:304,1537,1575`).

## Not claimed
No runtime success, no dispatcher path proof, no persona profitability. Colony/harvest/sale mechanics are source-proven; settlement success is not.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`; changed files `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`, `src/farmbench/engine/observe.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
