# Stage 7 — Profit

The persona is only interesting if a weather-aware aeration strategy can beat a naive one on a fixed seed. The committed reference year shows no seed is profitable, and there is no aeration lifecycle driver or scenario that could demonstrate an advantage. Moisture management cannot currently move the published score.

## What works

- The season machinery is intact: 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]), dual-basis NAV scoring (`src/farmbench/engine/scoring.ts#scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]), and a deterministic scripted driver that dries and delivers grain so crop lots actually settle (`src/farmbench/runner/scripted.ts#runScriptedFarmYear:563-595`; [[lat.md/runner-scripts#Scripted farm driver]]).
- Moisture *does* influence revenue at the margin: drying is required for the elevator to accept a lot (`scripted.ts:563-577`), and mycotoxin grading haircuts wet/long-held grain at sale (stage 6). So a naive agent that ignores moisture entirely is worse off than one that dries.
- Reference evidence is pinned and independently recomputed: `docs/reference/scripted-year-baseline.json` with `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit cents and harvested-lot counts against a fresh dispatcher run ([[lat.md/validity-evidence#Baselines]]).

## What is broken or missing for an AI agent

- **No fixed seed is profitable.** The committed baseline records `profitCents` −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable: false` on all three, one harvested lot each. [[lat.md/agent-readiness#Agent readiness audits]] and [[lat.md/validity-evidence#Baselines]] document that fixed-cost/yield calibration and a profitability floor remain external-data work. A strategy that can only reduce a loss is not a demonstrated profit edge.
- **Aeration has no lifecycle driver or scenario.** `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` / `DRIVER_BANDS` publish canonical score bands, and `src/farmbench/runner/scenario-library.ts#SCENARIOS` packages weather/market/operational families ([[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/runner-scripts#Personas and scenarios]]), but none exercises aeration. The scripted driver dries (`:570-574`) and **never calls `action:'aerate'`**, so the entire aeration mechanic is absent from the only long-horizon public run. There is no `aeration_response` driver, no published score band, and no counterfactual that an aeration-aware agent beats a naive one.
- **Even if such a driver existed, the edges are disabled.** With aeration defaulting to 20 °C / 50 % RH (stages 2–3), fuel uncharged (stage 4), heat damage uncomputed (stage 5) and aeration not repricing lots (stage 6), a "weather-smart" and a "never aerate" policy would settle nearly identically except for fan cash cost — which makes aeration strictly *negative* for NAV unless the mycotoxin gate happens to cross its 15 % cliff.
- **`scoreFarmRun` has no moisture/aeration bucket.** [[lat.md/scoring#NAV and outcomes]] breaks NAV into asset/liability totals, [[lat.md/agent-readiness#Agent readiness audits]] notes missing buckets for other capital; there is no credit for avoided heat damage, saved dryer fuel or improved storability, so the benchmark cannot reward the persona's skill even if the physics were wired.
- **Runtime profit verification was unavailable.** `bun run farmbench --help` and a seeded driver probe fail here with `CouldntReadCurrentDirectory` / injected EIO on all three bun binaries; no live model provider was invoked. The verdict rests on the committed baseline and source reading, which is the allowed fallback in the prompt.

## How to fix

- After F-01–F-08 land, add an `aeration_response` lifecycle driver/scenario with a published `DRIVER_BANDS` score band and a fixed-seed counterfactual: an agent that reads daily RH, aerates when EMC < lot moisture and dries only when needed must show strictly higher `profitCents` than a naive dry-everything or never-aerate policy on seed 1.
- Rebalance fixed household/rent costs, yields or dryer/fuel economics and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Publication gates]], [[lat.md/validity-evidence#Baselines]]); [[lat.md/validity#Calibration and performance]] is the home for the calibration evidence.
- Add a NAV/score bucket or explicit reconciliation line for avoided dockage and fuel saved so the moisture edge is visible in `scoreFarmRun` output.
- Re-run the baseline once runtime is available and record the aeration-aware score band in this folder; until then keep the verdict at "not agent-ready".

## Evidence

Source-verified plus committed artifact: `docs/reference/scripted-year-baseline.json` (profits above, all `profitable:false`); `scripted.ts:563-595` (dry + haul + sell, no aerate); `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `scoring.ts#scoreFarmRun`; `lifecycle-drivers.ts`, `scenario-library.ts` (no aeration driver/scenario); [[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/validity-evidence#Baselines]]. Runtime probe unavailable (environment EIO), see folder README.
