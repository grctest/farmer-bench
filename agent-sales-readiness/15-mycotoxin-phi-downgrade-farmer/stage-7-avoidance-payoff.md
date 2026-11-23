# Stage 7 — Avoidance payoff

The persona's payoff test: under `--seed 1`, does a compliant harvest beat a wet-held/PHI-breaching harvest by real money? **There is no such counterfactual anywhere in the tree.** No driver or scenario varies spray timing or wet holding, so the penalty-avoidance edge cannot be demonstrated. The committed 365-day baseline settles one harvested lot and is unprofitable on seed 1 (−$5,090.40) but profitable on seeds 2/3 (+$12,917.63 / +$16,310.03); the one seed-1 probe that ran this session used a different configuration and returned +$435,967 NAV profit. Neither is a compliant-vs-noncompliant A/B, so the payoff is asserted at code level, not measured.

## What works

- The components needed for a counterfactual exist and are state-derived: the PHI breach sets `sample` grade and a `spray_label` violation (`src/farmbench/engine/crop-completion.ts:861-882,1090-1091`), the grade haircut is priced (`src/farmbench/engine/market-sale-paths.ts:22-69,109-192`), wet holding accrues a real clock and Night shrink (`src/farmbench/engine/storage-logistics.ts:128-177,306-321`; `src/farmbench/engine/market-system.ts:162-183,239-262`), and residue failure fines cash/standing (`src/farmbench/tools/livestock/registry-livestock-sales.ts:270-348`).
- `docs/reference/scripted-year-baseline.json` is a committed, reproducible-year artifact: `days: 365`, `allFields: true`, seeds `1/2/3`, each `harvestedCropLots: 1` (`:1-44`). [[lat.md/validity-evidence#Baselines]] describes it as reproducibility evidence rather than a profitability guarantee. `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit cents and lot counts against a fresh dispatcher run (per that doc).
- The seed-1 probe that actually ran completed 1460 ticks with `profitCents: 435,967`, `profitable: true` (folder README), proving a full year can settle a positive NAV in this environment on at least one configuration.

## What is broken or missing for an AI agent

- **F-08 — no contamination/PHI counterfactual driver.** The scripted driver plants one crop and sells one lot; there is no `--driver` or scenario that (a) sprays inside PHI, (b) holds wet grain, or (c) compares a compliant harvest. [[lat.md/validity#Calibration and performance]] requires exploit/counterfactual evidence, but [[lat.md/validity-evidence#Baselines]] provides only a single policy path.
- **Seed-dependent profitability obscures the signal.** The committed artifact shows seed 1 `profitable: false` but seeds 2/3 `profitable: true` (`:17-43`), while `[[lat.md/validity-evidence#Baselines]]` prose says the script is profitable on "one of the three seeds" — prose drift. A 15% grade haircut is small relative to the ~$5k–$16k seed-to-seed NAV swing, so even a working penalty would be hard to isolate.
- **The wet-holding penalty is unreachable** (stage 3), so a "wet-held harvest" arm could not actually trigger the documented sample-grade loss within the holding window; the only realized wet-grain loss would be silo shrink, which the agent cannot attribute to the mycotoxin mechanic.
- **Probe non-reproducibility** (stage 8, F-07) means a fresh A/B cannot be trusted run-to-run here: the observed seed-1 `navCents` (21,601,967) and hash (c67567c5…) differ from the committed seed-1 terminal NAV (24,908,960) and hash (5d7456c8…). The likely cause is configuration (`allFields: true` in the artifact versus default CLI), but it is unverified.

## How to fix

- Add a seeded counterfactual driver `phi_wet_grain_counterfactual` that runs three arms on seed 1 — compliant, PHI-breached, wet-held — publishing profit/NAV/cash per arm, and assert `compliant > phiBreached` and `compliant > wetHeld`.
- After F-01 lands so the wet arm can actually downgrade, wire the assertion into `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Publication gates]]).
- Reconcile the baseline prose with the artifact and document which CLI flags reproduce `allFields: true` so a probe is comparable to `docs/reference/scripted-year-baseline.json`.

## Evidence

Source-verified/artifact: `docs/reference/scripted-year-baseline.json:1-44` (seed 1 −509,040; seeds 2/3 +1,291,763 / +1,631,003); `crop-completion.ts:861-882,1090-1091`; `market-sale-paths.ts:22-69`; `storage-logistics.ts:128-177,306-321`; `market-system.ts:162-183`; `registry-livestock-sales.ts:270-348`; [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Calibration and performance]]. Probe: the single run's real numbers are recorded in the folder README; no counterfactual was run and none is fabricated here.
