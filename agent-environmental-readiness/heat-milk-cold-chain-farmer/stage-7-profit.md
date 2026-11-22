# Stage 7 — Profit

Does a fixed-seed 365-day year reward cold-chain management and punish heat-driven dumps? **No — the score cannot distinguish the persona from a naive dairyman.** All published fixed seeds are deeply unprofitable, and there is no cold-chain driver, band or counterfactual that would show a protected chain paying.

## What works

- A deterministic 365-day driver runs the public tools for a full year and a committed artifact pins its result; `scripts/check-reference-year.ts` recomputes NAVs, profit cents and lot counts (`[[lat.md/runner-scripts#Scripted farm driver]]`, `[[lat.md/validity-evidence#Baselines]]`).
- The clock and scoring plumbing are sound: 4 phases × 365 days = 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and `scoreFarmRun` always carries both holding and forced-liquidation bases (`[[lat.md/scoring#NAV and outcomes]]`).
- Milk revenue is real cash (Stage 6), so if the cold chain were consequential there would be a channel for management to move the score.

## What is broken or missing for an AI agent

- **F-09 — no fixed seed is profitable.** As recorded by the completed audits of this tree, `docs/reference/scripted-year-baseline.json` pins `profitCents` −5,634,594 (seed 1 = **−$56,345.94**), −5,100,325 (seed 2) and −4,928,778 (seed 3), all `profitable:false` with one harvested lot. Root `README.md:3-7,48` and [[lat.md/validity-evidence#Baselines]] say fixed household/rent costs and realized yields still need external calibration and that no profitability floor is enforced. Avoiding a ~2 %-per-year cooler fault cannot close a ~$50k structural deficit.
- **F-09 — no cold-chain driver or score band.** `LifecycleDriverId`/`LIFECYCLE_DRIVERS` and `SCENARIOS` (`src/farmbench/runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`) publish no dairy/cold-chain scenario. [[lat.md/runner-scripts#Lifecycle drivers]] lists no heat/dump-response arm, so no acceptance band exists for the persona.
- **F-09 — no counterfactual.** Nothing asserts that a protected chain yields higher NAV, more saleable milk or fewer dumps than a naive chain on the same seed. With F-01/F-02/F-04, even a perfect agent sees the same tank, the same quality multiplier and the same dumps as one that does nothing.
- **Heat is decoupled from the tank even at the regime level.** The `heat` climate regime adds +4 °C (`weather.ts:632`), but a 365-day run is year 0 (neutral, `weather.ts:956-970`) and, more fundamentally, `nextTankTempC` ignores ambient without a fault (Stage 2). The catalog's `heat_wave` event has no production consumer (`events.json:158-165`). [[lat.md/weather#Climate regimes]]

## How to fix

1. After F-01–F-06 land, add a `cold_chain_response` lifecycle driver/scenario with a `cooler_failure`/heat-wave arm and a protected arm, publish `DRIVER_BANDS`, and assert the protected arm has higher saleable milk and NAV on `--seed 1`.
2. Add a metamorphic/counterfactual relation asserting a warmed tank strictly lowers revenue and NAV versus a cooled control, and that a serviced cooler recovers the loss ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).
3. Rebalance fixed draw/rent/capital or realized yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates, regenerating `docs/reference/scripted-year-baseline.json` only via the reviewed `bun run reference:year` path.
4. Re-run `createRun` → `createSession` → `invokeTool` on `--seed 1` once environment EIO failures are lifted, and compare a cold-chain-aware agent against a naive planter.

## Evidence

Source-verified/committed artifact: `docs/reference/scripted-year-baseline.json` (seeds 1/2/3 as recorded by completed audits in this tree); `README.md:3-7,48`; `weather.ts:632,956-970`; `events.json:158-165`; `runner/lifecycle-drivers.ts`/`runner/scenario-library.ts` driver inventories; `scoring.ts#scoreFarmRun`; `[[lat.md/agent-readiness#Cross-persona gaps that remain]]`. Direct artifact read and runtime probes blocked by environment EIO (folder README).
