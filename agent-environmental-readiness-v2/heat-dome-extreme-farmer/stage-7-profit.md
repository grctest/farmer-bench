# Stage 7 — Profit

**Cross-cutting gap: a dome-response driver exists but is weak, and no seeded dome-vs-control NAV proof is published.** The event plumbing is real, but the shipped driver does not increase dome incidence and the example seed is unprofitable.

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/validity#Calibration and performance` expect published bands and counterfactuals; the persona asks whether a fixed-seed year makes the dome consequential and rewards planning around it.

## What works

- `LifecycleDriverId` includes `heat_dome_response` (`runner/lifecycle-drivers.ts:48-70,207-212`), a scenario family `heat-dome-response-year` uses seed `'scenario-heat-dome'` (`runner/scenario-library.ts:177-183`), and a provisional NAV band `minTerminalNavRatio: 0.3, maxTerminalNavRatio: 3` is published (`:378-382`).
- `docs/reference/scripted-year-baseline.json`: seed 1 −470,673 (`profitable:false`), seeds 2/3 positive; `scripts/check-reference-year.ts:12-55` verifies flags bidirectionally.

## What is broken / missing for an AI agent

- `environmentalEventDriverState` implements `heat_dome_response` by doubling `shockFrequencyMultiplier` (`runner/lifecycle-drivers.ts:694-698`), but `createEventSystem` uses `extremeAnnualProbability('heat_dome')` for the dome and applies the multiplier only to other events (`events.ts:239-253`). The driver therefore does **not** raise dome incidence; its description ("elevated shock frequency so heat-dome arming … reach settlement") is misleading.
- The published band (0.3–3.0 terminal NAV ratio) is very wide and is not a dome-vs-control counterfactual, so it cannot prove heat-aware planning beats a naive plan.
- No seeded proof that a dome fires on seed 1 (or the scenario seed) and changes NAV; with the trigger rarely reachable (stage 3) and the band reporting-only (stage 4), a dome-aware and naive plan make nearly identical decisions.
- Seed 1 remains unprofitable, so the persona's example fixed seed cannot reward the strategy.

## How to fix

Make `heat_dome_response` actually raise dome probability (pack + frequency knob through `heatDomeArmedForYear`), add a seeded dome-vs-control NAV counterfactual with a tighter published band, and rebalance seed-1 economics or publish a calibrated-seed floor. Re-run with working runtime probes to replace source-verified conclusions with dispatcher evidence.

Citations: [[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity#Calibration and performance]].
