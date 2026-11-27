# Stage 7 — Profit (drought-heat at bloom)

**Intent.** A fixed-seed 365-day year should reward hedging drought/heat and punish ignoring them (`README.md`; `lat.md/scoring.md`).

**Source-verified.** `docs/reference/scripted-year-baseline.json` publishes seeds 1–3 at `profitCents` −20,105,289 / −26,548,381 / −13,077,812, all `profitable:false`. Its `mechanicScenarios` (line 47+) contain sale/hedge/grade scenarios but **no drought, heat, regime or apiary-hydration scenario**. `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` lists only `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade` — no drought/heat apiary lens. The `honey_grade` lens is a static grade patch applied at NAV time (`:88-103`), not a simulated season behavior.

**Runtime probe.** Not a season run: only pure functions were probed (regime, forage, heat curve). No full 365-day driver was executed because the Bun runtime is unavailable in this shell (catalog loader uses `Bun.file`); no live provider was invoked. Profit claims here are source-verified from the committed baseline, not runtime-probed.

**Finding (High).** There is no published fixed-seed season demonstrating that hedging drought/heat beats ignoring it; the only full-year reference is unprofitable on all three seeds. **Fix:** add paired `drought_regime`/`heat_dome` apiary scenarios to `mechanicScenarios` or a careful/control counterfactual in `lifecycle-drivers-environmental.ts`, publishing NAV/profit deltas.

**Verdict:** mechanics are consequential per-tick, but the season-level profitability claim is unproven.
