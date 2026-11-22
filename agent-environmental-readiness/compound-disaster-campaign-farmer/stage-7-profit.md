# Stage 7 — Profit

Question: does a fixed-seed 365-day year make the stacked campaign consequential and reward correct response, or is it cosmetic? **Cosmetic.** No campaign is scheduled, no compounding is applied, and the only published fixed-seed reference year loses money on every seed — so there is no evidence that correct compound-disaster response can turn a profit.

## What works

- A deterministic 365-day reference result is committed and reproducible: `docs/reference/scripted-year-baseline.json` records `driver: scripted_farm_year`, `standard` ruleset, 365 days, seeds 1/2/3 with opening NAV 26,586,000 cents and `harvestedCropLots: 1` each ([[lat.md/validity-evidence#Baselines]]).
- The clock is exactly 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS:20`; `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR:8`), and scoring uses dual cash/accrual bases (`src/farmbench/engine/scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]] [[lat.md/scoring#Scoring and benchmark]]
- The pieces that would make a campaign consequential exist in isolation and do settle cash: incident response costs and unmitigated losses (`emergency-response.ts:180-305`, called via `labor-system.ts:546`), hail/flood quality and kill effects (`agronomy.ts:1002-1117`), and replant settlement (`crop-completion.ts:633-664`).

## What is broken or missing for an AI agent

- **F-08/F-09 — no profitable fixed seed and no compound driver.** The committed reference: seed 1 profitCents **−5,634,594**, seed 2 **−5,100,325**, seed 3 **−4,928,778**, all `profitable: false`. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yield need external calibration and no profitability floor is enforced. `LIFECYCLE_DRIVERS` (`lifecycle-drivers.ts:36-90`) has no compound-disaster driver, and the "Compound" scenario families (`scenario-library.ts:248,357`) are descriptive labels only — so no fixed-seed run actually exercises the persona's strategy.
- **F-01/F-02 — the campaign cannot move the score.** Because `COMPOUND_DISASTER_CAMPAIGNS` and `compoundEventFactor` have no production callers, there is no campaign outcome to score; hazard damage comes from independent catalog events, and incident costs are agent-declared. Perfect "campaign play" and no play are indistinguishable in NAV.
- **F-06/F-07 — no counterfactual.** There is no seeded test asserting that a wind→hail→flood→replant campaign arm has lower NAV than a control or that a timely replant recovers value; validation machinery for counterfactuals exists (`src/farmbench/validity/counterfactual.ts#labelCounterfactualExperiment`) but is not applied to this seam. [[lat.md/validity#Publication gates]]
- **Scope note:** this audit deliberately excludes fertility, irrigation hardware, and grain marketing except where the campaign changes them, per the prompt's guardrails; the ~$50k structural loss is recorded as context, not re-audited here.

## How to fix

1. After F-01–F-05 land, add a `compound_disaster_year` driver/scenario that schedules the seeded campaign and publishes its score band in the reference artifact.
2. Add a fixed-seed counterfactual asserting (a) the campaign arm lowers NAV/yield versus control, (b) correct playbook response + timely replant recovers a measurable share, and (c) `compoundFactor > 1` when steps overlap.
3. Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; verify a compound-aware agent beats a naive planter on seed 1 once runtime probes are available. [[lat.md/validity#Calibration and performance]]

## Evidence

Source-verified + committed artifact: `docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `lat.md/validity-evidence#Baselines`; `lifecycle-drivers.ts:36-90`; `scenario-library.ts:232-375`; `clock.ts:20`; `calendar.ts:8`; `agronomy.ts:1002-1117`; `emergency-response.ts:180-305`. Runtime seeded probe unavailable (environment EIO); see folder README.

Cross-links: [stage 6 — replant squeeze](stage-6-replant-squeeze.md) · [findings](findings-and-fixes.md)
