# Stage 7 — Quality payoff

Design intent: under a fixed seed, broken shells must earn less than intact shells.

Current source/artifact: `docs/reference/scripted-year-baseline.json` records lens `19-egg-shell-quality-farmer`, seed 3, metric `cash`, `deltaCents: 55910`, `pass: true`. The priced chain is `shellQualityPct` → `eggShellQualityMultiplier` (`registry-livestock-sales.ts:213-230,513`) and housing tier → `eggPremiumMultiplierFor` (`housing.ts:288`, applied `:981`) → `baseRevenueCents` (`:975-982`) → cash. Runtime probe confirms multiplier values (stages 3–5).

Verdict: **gap is real.** Evidence: **committed-artifact** + **runtime-probed** multipliers; no fresh `--seed 1` probe was run. [committed-artifact + runtime-probed]
