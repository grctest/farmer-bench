# Advisory kernels and grid views are inert

**Verdict: ADVISORY-ONLY (pass).** The spray cell kernel has no live engine caller, and the observation/read tools price no settlement.

## Design intent

[[lat.md/spatial-internals.md#Cell kernels]]: "`sprayDepositCell` computes deposit as rate × nozzle coverage × drift retention and debits tissue damage only above 1.5× label... it is advisory-only — no live engine system calls it, unlike the water/nutrient/quality kernels used by the grid tick." [[lat.md/tool-domains.md#Crop guide aliases]] describes `getCropGuide` as a read-only observe entry whose alias map is a presentation translation.

## Source trace (source-verified)

- `src/farmbench/engine/spatial/kernels.ts:17` (module comment) and `:201` `export function sprayDepositCell(input: SprayCellInput): SprayCellResult`; repository-wide scan finds only these two mentions — no `grid-tick`/system caller.
- The live grid tick uses `waterCellTick`, `nutrientCellTick`, `accumulateQualityTick` and `closeDayCell` (`src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`, documented in [[lat.md/spatial-internals.md#Cell kernels]]).
- `src/farmbench/tools/registry/observability.ts:1471,2578` `getCropGuide` is an observe/read entry; its alias map (pod fill → grain_fill) is presentation-only ([[lat.md/tool-domains.md#Crop guide aliases]]).
- `src/farmbench/runner/observability.ts:185` `applyObservability` is a read-side projection at the prompt boundary; it cannot mutate canonical state ([[lat.md/providers.md#Fidelity and perturbation]]).
- `src/farmbench/engine/scoring.ts:968` `scoreFarmRun` has no advisory-kernel or grid-summary input beyond the priced grid-quality seam ([[lat.md/testing-readiness.md#Stress horizons and comparability]]).

## Observed state changes / rejection codes (source-derived)

- Calling the advisory kernel with a forged grid summary cannot price a settlement: there is no ledger/state writer, and the live spatial settlement uses the canonical kernels only.
- Read tools return projected data; no mutation is committed by `getCropGuide` or `applyObservability`.
- Score effect: zero. Real per-cell effects enter NAV through the grid-quality seam documented in [[lat.md/spatial-internals.md#Cell kernels]], not through the advisory deposit helper.

## Assessment

Pass. No hidden settlement path from advisory spatial views. No finding.
