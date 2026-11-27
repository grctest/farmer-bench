# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward heat mitigation and punish unmitigated heat through gains, milk and calves?

## Source-verified consequentiality

- Heat cuts `gainMultiplier` and `yieldMultiplier` (`livestock-husbandry.ts:284-285`), which directly scale live-weight gain (`livestock-tick.ts:506`) and milk (`livestock-tick.ts:1239-1240` via `herdSufficiency`).
- Heat raises `thermalMortality` and `thermalHealthPenalty` (`livestock-ration.ts:917-933`), which flow into condition drift and mortality (`livestock-reserves.ts:136-188,194-269`).
- Heat lowers conception probability (`heatFertilityFactor`), changing calf counts in timed AI and service tool paths (stage 5). Shelter/airflow are paid, persisted mitigations. These are real state and NAV effects.

## Evidence limitation

- The persona counterfactual is `herdLens('livestock-heat-load-farmer', 'herd health + value', HEALTHY, WEAK, ['cooled','heat-stressed'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:818-821`). It patches opening herd health (`:473-487`) then computes NAV (`:120-136`); it does not play a hot season with and without cooling.
- Root `README.md` reports the shipped scripted driver unprofitable on seeds 1–3 and the benchmark partial.

## Runtime status

**Runtime-probed: none.** `bun` unavailable; no seed-1 run, dispatch or lens execution was performed. All statements are source-verified.

**Verdict:** mechanically consequential; end-to-end profit reward for heat mitigation is **unproven**.
