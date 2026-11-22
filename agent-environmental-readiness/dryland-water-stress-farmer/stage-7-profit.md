# Stage 7 — Profit

Does a fixed-seed 365-day year reward moisture-aware rainfed decisions and punish exposure at sensitive stages, or is drought cosmetic? **Drought is not cosmetic, but it is not stage-aware — and no fixed seed is profitable.** The rainfed legacy water factor lowers bushels and revenue, yet a dry spell at a critical stage is priced identically to one at any other stage, so a moisture-aware drought strategy cannot beat a naive planter. The published reference year is deeply unprofitable on every seed. [[lat.md/validity-evidence#Baselines]] [[lat.md/scoring#NAV and outcomes]]

## What works

- Scoring is real and dual-basis: `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) always returns holding and forced-liquidation NAVs; bankruptcy forces the liquidation basis ([[lat.md/scoring#NAV and outcomes]]).
- The 1460-tick clock and work-order settlement run end to end ([[lat.md/simulation#Phase clock]], [[lat.md/scheduler]]). `docs/reference/scripted-year-baseline.json` records `outcome: "completed"` and one harvested lot on each of seeds 1–3, so a 365-day crop cycle genuinely completes and settles.
- The legacy drought path is consequential: soil water → `waterStress` → `waterQuality` → `cumulativeQuality` → bushels → cash (Stages 2, 4, 6). An exposed rainfed field really does harvest fewer bushels than an unexposed one.

## What is broken or missing for an AI agent

- **F-08 — no fixed seed is profitable.** `docs/reference/scripted-year-baseline.json:14-45`: seed 1 profitCents −5,634,594 (−$56,345.94), seed 2 −5,100,325 (−$51,003.25), seed 3 −4,928,778 (−$49,287.78); `profitable: false` on all three, opening NAV 26,586,000¢. `README.md:3-7` states the shipped economics are uncalibrated and not proven playable; [[lat.md/validity-evidence#Baselines]] records that `scripts/check-reference-year.ts` does not enforce a profitability floor because realized yields and fixed household/rent costs still need calibration. No drought play can turn these runs profitable.
- **F-02 — stage-aware play cannot move the score.** Since the Ky overlay is irrigation-gated (Stage 4), avoiding a flowering-week dry spell earns the same NAV as avoiding a vegetative-week one. There is no counterfactual asserting that a stage-aware rainfed plan beats a naive one; no `dryland_water_stress` lifecycle driver or scenario pack publishes such a band ([[lat.md/runner-scripts#Lifecycle drivers]]). [[lat.md/validity#Calibration and performance]]
- **F-03/F-06 — the signal the agent would act on is absent.** With no stress/ET/rain observation (Stage 1) and uncalibrated dry spells (Stage 2), even a perfect agent cannot identify *when* the sensitive stage is being hit. The strategy is unplayable, not just unrewarded.
- **F-09 (info) — the benchmark itself flags the limit.** [[lat.md/agent-readiness#Final remediation pass (current implemented state)]] records that fixed-cost/yield calibration and a profitability floor remain open items requiring external data or a product decision; profitability is the shared external-data gap across all scenario sweeps.

## How to fix

1. After F-01–F-04 land, add a `dryland_water_stress` lifecycle driver/scenario with a published score band, and a counterfactual asserting lower NAV for a flowering-period dry spell than for the same deficit at `V6_V12`, plus recovery when the deficit is avoided. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
2. Calibrate realized yields and fixed household/rent costs, then enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Publication gates]]).
3. Verify with `--seed 1` through `createRun → createSession → invokeTool` that a moisture-aware rainfed plan (stage-aware planting/sizing, deficit observation, no irrigation) beats a naive planter on NAV, once the runtime EIO fault is cleared.

## Evidence

Source-verified + committed artifact: `docs/reference/scripted-year-baseline.json:14-45`; `README.md:3-7`; `engine/scoring.ts#scoreFarmRun` (dual-basis); `scripts/check-reference-year.ts` behavior per [[lat.md/validity-evidence#Baselines]]; [[lat.md/agent-readiness#Final remediation pass (current implemented state)]]. Runtime driver probe unavailable (environment EIO), see folder README.
