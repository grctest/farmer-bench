# Stage 7 — Profit

The final question is whether a fixed-seed 365-day year rewards careful, hazard-aware siting and punishes lethal sites. It does not: no fixed seed is profitable, the reference year contains no bee actions at all, and the only apiary lifecycle driver is a daily inspection stub. Siting scores are not part of any published score band or counterfactual.

## What works

- NAV and scoring are real and dual-basis (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `computeNav`, `forcedLiquidationNav`; [[lat.md/scoring#NAV and outcomes]]), and a 365-day run advances exactly 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`). Honey lot value and pollination contract revenue post balanced ledger entries (`registry-apiary-harvest.ts:238-252`; `bees.ts:1035-1049`), so honey *can* contribute to NAV and cash.
- The apiary system runs in the standard system set when the apiary catalog is present (`src/farmbench/engine/systems.ts:16,128,167-168`) and an `apiary_season_loop` driver id and score band are declared (`src/farmbench/runner/lifecycle-drivers.ts:39,95-100,229`). [[lat.md/runner-scripts#Lifecycle drivers]]

## What is broken or missing for an AI agent

- **No fixed seed is profitable.** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable: false` on all three, one harvested crop lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yield need external calibration and `scripts/check-reference-year.ts` enforces no profitability floor. A careful siting strategy cannot lift a year above zero because the underlying economics do not clear a floor.
- **The reference driver has no bees.** A source search of `src/farmbench/runner/scripted.ts` finds zero `manage_bees`/`apiary`/honey calls; the published baseline is a crop-and-layer year. It gives no evidence about apiary profitability or siting whatsoever.
- **The apiary driver is an inspection stub.** `apiary_season_loop` dispatches only `[{ name: 'manage_bees', args: { action: 'inspect' } }]` daily (`lifecycle-drivers.ts:605-612`) — no `establish`, `place`, `reposition`, `harvest` or `sell_product`. It never builds a colony, never moves one, never harvests or sells honey; the declared band at `:229` therefore measures an empty apiary.
- **No siting counterfactual exists.** No test or driver compares hazardous vs safe siting NAV/honey; `tests/unit/engine/apiary-hive-management.test.ts:155-213` checks a single tick, not a season. Given F-01/F-04 the two arms would converge anyway.
- **Hazards are unmonetised.** `driftSetbackDistanceM` is dead (`weather.ts:836-847`), `SITING_SPRAYER_ROUTE` is inert (`apiary-quality.ts:374-381`), `herdHealthPerDay` is unused (`apiary-quality.ts:370`), and neither siting score nor `siteKind` reaches `get_apiary_quality` or alerts (Stage 1). There is no priced consequence an agent could optimize toward.
- Runtime verification of any of this is blocked: every `bun` entry path fails with injected `EIO reading ...` on `src/**` (folder README), so no seed-1 probe confirms the counterfactual.

## How to fix

- After F-01–F-05 land, add a `hive_siting_response` lifecycle driver that establishes colonies, scores and places them, relocates on a hazard alert, harvests and sells honey through public tools; publish its seed-1 score band in `LIFECYCLE_DRIVERS`/`DRIVER_BANDS` (`lifecycle-drivers.ts:52,61-100,199-235`).
- Add a `siting-hazard counterfactual`: same seed, hazardous vs safe `siteKind`, assert lower honey, lower terminal NAV and a visible alert on the hazardous arm, and record it in `scripts/check-reference-year.ts`/validity evidence ([[lat.md/validity#Calibration and performance]]).
- Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor before claiming a playable year; the current all-seed loss is an external-data/product decision, not something siting tuning can fix ([[lat.md/validity-evidence#Baselines]]).
- Once runtime is available, confirm with `--seed 1` through `createRun → createSession → invokeTool` that a hazard-aware placement beats a naive one; until then treat all profit claims as source-verified only.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `lifecycle-drivers.ts:39,52,95-100,199-235,605-612`; `scripted.ts` (no bee calls); `scoring.ts#scoreFarmRun`; `registry-apiary-harvest.ts:238-267`; `bees.ts:1035-1049`; `apiary-quality.ts:370,374-381`; `weather.ts:836-847`; `tests/unit/engine/apiary-hive-management.test.ts:155-213`. Runtime probe unavailable (environment EIO), see folder README.
