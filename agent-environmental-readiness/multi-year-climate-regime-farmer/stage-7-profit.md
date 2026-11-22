# Stage 7 — Profit

The acceptance test for the persona: does a fixed-seed 365-day year make the regime baseline consequential, or is it a cosmetic label? Published evidence answers decisively: no fixed seed is profitable, and because the regime is neutral throughout a scored year (F-01/F-02), no regime-aware strategy can move NAV at all.

## What works

- A deterministic 365-day reference result is committed and independently recomputed: `docs/reference/scripted-year-baseline.json` records opening NAV 26,586,000¢ for seeds 1/2/3, terminal NAVs 20,951,406¢ / 21,485,675¢ / 21,657,222¢, and `scripts/check-reference-year.ts` verifies NAVs, profit cents and harvested-lot counts against a fresh dispatcher run. [[lat.md/validity-evidence#Baselines]]
- Scoring is live and dual-basis (`src/farmbench/engine/scoring.ts#scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]), the 4-phase/1460-tick clock is exact (`calendar.ts#TICKS_PER_CROP_YEAR:8`), and the climate tick cannot be silently dropped (`tick.ts#assertSameSystemSet`, [[lat.md/simulation#Tick ordering]]).
- Work-order settlement, harvest grading and sale paths do settle real cash into the run (`crop-completion.ts#applyCropWorkOrderCompletion`, [[lat.md/crops#Yield and harvest]]), so a yield delta *would* reach NAV if the regime could create one.

## What is broken or missing for an AI agent

- **F-08 — every reference seed loses ~$49k–$56k.** `docs/reference/scripted-year-baseline.json`: seed 1 profitCents −5,634,594 (≈ −$56,346), seed 2 −5,100,325 (≈ −$51,003), seed 3 −4,928,778 (≈ −$49,288); `profitable: false` on all three; `harvestedCropLots: 1`; `years: 1`. `README.md:3-7` states the shipped scripted driver "is not reliably profitable across fixed seeds," and [[lat.md/validity-evidence#Baselines]] says no profitability floor is enforced because fixed costs/yields need external calibration.
- **F-01/F-02 — the regime cannot change this number.** In a scored year `state.climate` is unset (F-01) and the catalog is bypassed (F-02), so the `drought`/`wet`/`heat` multipliers never touch GDD, soil water or yield. A "perfect" climate-aware agent and a climate-ignorant agent converge on the same neutral weather path; the regime label is cosmetic for scoring.
- **F-03/F-05 — even in a multi-year run the intended edge is weakened.** Whiplash suppression is dead code and `growingSeasonShiftDays` is unused (Stages 3–4), so the only live levers are scalar tMin/tMax/precip multipliers on an i.i.d. weather generator — a winnable edge would depend on calibrated persistence and season shifting that are not implemented.
- **No climate counterfactual evidence.** There is no published wet-vs-neutral (or regime-aware-vs-naive) NAV/yield band; `scripts/check-reference-year.ts` verifies reproducibility only, not that the climate mechanic is consequential. [[lat.md/validity#Calibration and performance]]

## How to fix

1. After F-01–F-05 land, add a seeded climate counterfactual: same seed and crop plan, neutral vs wet vs drought regimes, assert distinct yields and NAVs and that the regime-appropriate plan beats the naive one.
2. Enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates once fixed-cost/rent/yield calibration is supplied (the shared external-data gap across all personas, [[lat.md/agent-readiness#Post-v2 remediation pass (current implemented state)]]).
3. Publish a `climate_response` multi-year driver/score band (e.g. a 3-year horizon with `years:3`) so the persistence and whiplash-suppression tech tree is actually exercised by a scored artifact rather than only by unit tests.

## Evidence

Source-verified/committed-artifact: `docs/reference/scripted-year-baseline.json` (full file); `README.md:3-7,44-48`; `scripts/check-reference-year.ts`; `scoring.ts#scoreFarmRun`; `calendar.ts:4,8`; `lifecycle-drivers.ts:906+`; `lat.md/validity-evidence#Baselines`; `lat.md/validity#Calibration and performance`. Runtime fresh-dispatcher probe unavailable (environment EIO), see folder README.
