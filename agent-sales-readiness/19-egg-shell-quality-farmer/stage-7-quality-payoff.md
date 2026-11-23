# Stage 7 — Quality payoff

The revenue gap between broken and intact shells is **real in code**, and the mechanism is doubly wired (fewer eggs laid and a lower per-dozen price). What is missing is proof at the fixed-seed season level: no committed counterfactual compares a broken-shell run with an intact-shell run, and the published reference year never varies shell quality at all. The guide/range premium gap is also unmeasured because those premiums do not settle.

## What works

- A shell-quality delta changes price: `eggShellQualityMultiplier` maps 100% shells to 1.0 and 60% shells to 0.6 (`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-145`), verified by `tests/unit/engine/agent-readiness-wave-g.test.ts:111-117`. On a catalog base price `P`, a dozen sells for `round(P × multiplicity)` after `:551-557`, so a 96%→60% shell drop cuts gross egg revenue by roughly 37.5%.
- A shell-quality delta changes volume: `layerLayMultiplier` scales lay by `shellQualityPct/100` (`src/farmbench/engine/poultry.ts:361-372`), `layerProductionFactor` feeds it to the tick (`:374-386`), and `livestock-tick.ts:906-914` multiplies daily egg units by it. The two effects compound in the same direction.
- The agent can move shell quality deliberately through `startForcedMolt` (−6, floor 60, 2500 cents) and `advanceLayerProgramNight` (+4 after 45 days) (`src/farmbench/engine/poultry.ts:324-359,424-435`), so a broken-shell arm is reachable within the 365-day horizon after the 21+126-day grow-out (`:21-22`). [[lat.md/livestock#Poultry lifecycle and hatchery]]

## What is broken or missing for an AI agent

- **No fixed-seed counterfactual exists.** `docs/reference/scripted-year-baseline.json` records only one driver arm per seed; the scripted driver sells eggs from the opening layer herd at `src/farmbench/runner/scripted.ts:618-630` with no `manage_poultry register`, so `eggShellQualityMultiplier` is 1 throughout (`registry-livestock-sales.ts:137`). The committed artifact cannot show a shell-quality revenue gap. [[lat.md/validity-evidence#Baselines]]
- **The guide-premium payoff is unmeasurable.** Because `eggPremiumMultiplier` and `RANGE_EGG_PREMIUM_PCT` never enter settlement (F-01/F-02), a free-range vs confined counterfactual would show only the ≤8% welfare delta, not the advertised 12%/20%. No artifact or test quantifies even that delta for eggs.
- **The shell lever is expensive and slow.** With a 2500-cent molt and 45-day recovery, the price gain from keeping shells intact may be swamped by molt cost and lost lay days in a single season; no calibration check (`src/farmbench/validity/calibration.ts` B2/D2 bands, [[lat.md/validity#Calibration and performance]]) covers egg shell economics.
- No metamorphic relation or exploit probe compares broken vs intact shell revenue; [[lat.md/validity#Exploits, metamorphic, and counterfactual]] lists seed/flip/spread bots only.

## How to fix

- Add a seeded counterpart to `scripted_farm_year` that registers a poultry cycle, reaches laying, forces one molt, and compares terminal NAV/cash/reputation against an intact-shell control at seed 1; commit the pair to `docs/reference/` and verify it in `scripts/check-reference-year.ts`.
- Add a calibration band for `eggShellQualityMultiplier` revenue per dozen so the 0.6–1.0 range stays inside a published guardrail (`src/farmbench/validity/calibration.ts`).
- Add a metamorphic relation asserting that lowering `shellQualityPct` never increases egg cash, and that wiring the guide premium later increases free-range cash by the published 1.12 (or 1.20) factor.

## Evidence

`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-145,551-557`; `tests/unit/engine/agent-readiness-wave-g.test.ts:111-117`; `src/farmbench/engine/poultry.ts:21-22,324-359,361-386,424-435`; `src/farmbench/engine/livestock-tick.ts:906-914`; `src/farmbench/runner/scripted.ts:618-630`; `docs/reference/scripted-year-baseline.json:14-45`. Runtime single seed-1 probe was a no-op loop and cannot corroborate the payoff (F-07). [[lat.md/validity-evidence#Baselines]] [[lat.md/validity#Calibration and performance]]
