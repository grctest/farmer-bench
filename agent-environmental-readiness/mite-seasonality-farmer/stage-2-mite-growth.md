# Stage 2 — Mite growth: does Varroa track warm brood months or a flat constant?

This stage asks the persona's central question: does mite pressure rise in warm brood-rearing months and stall in cold months, or is growth a flat year-round constant? Design docs frame apiary outcomes as weather- and season-driven ([[lat.md/livestock#Livestock and apiary#Apiary]], [[lat.md/weather]]), and the catalog exposes `daily_mite_growth` as if it were a live knob ([[lat.md/catalog-domains#Catalog domains#Registers and realism data]]).

## Reality: a flat constant, with no seasonal term

- `updateColony` (`src/farmbench/engine/bees.ts:183-208`) is the only per-colony growth step. It computes `miteLevel = min(1, colony.miteLevel + update.miteGrowth * (1 - colony.healthPct / 100))` (`bees.ts:197-200`). `BeeUpdate.miteGrowth` is a plain number (`bees.ts:173-179`); there is no day, month, temperature, GDD, bloom, or brood parameter in either `BeeUpdate` or `updateColony`.
- The only production caller passes `miteGrowth: rules.daily_mite_growth / 4` (`bees.ts:754`) inside `createApiarySystem` (`bees.ts:595`). `rules` is `catalog.colony` (`bees.ts:598`), and `apiary.json` pins `daily_mite_growth: 0.001` — a single fixed value for all 365 days. Grep of `src/` finds no other consumer of `daily_mite_growth` or `miteGrowth` beyond the schema, the field declaration, the multiplication, and this call.
- The `(1 - healthPct/100)` factor is a **health feedback, not a season**: healthier colonies grow mites more slowly. It is the only modulation of mite growth anywhere in the engine.

## The growth curve is self-arresting and never reaches a threshold

- While `miteLevel ≤ 0.5`, `updateColony` sets `healthPct = min(100, healthPct + 1)` (`bees.ts:201-206`). The apiary system runs every tick (rates are divided by 4, confirming 4 ticks/day), so a colony starting at `starting_health_pct: 80` reaches 100 in about 5 ticks (~1.25 days). Thereafter `(1 - 100/100) = 0` and mite growth stops entirely.
- From `starting_mite_level: 0.1` (`apiary.json`), total growth over the entire year is approximately `0.00025 × (0.20 + 0.19 + … + 0.01) ≈ 0.0005`, leaving `miteLevel ≈ 0.1005` at harvest. It never reaches the `apiary:mite` alert threshold of `0.4` (`bees.ts:552-557`) nor the `miteLevel > 0.5` health-damage branch (`bees.ts:204-205`) under normal play.
- The only ways to raise mite load above the starting value are (a) an already-sick colony injected into state (as the unit tests do, e.g. `tests/unit/agent-readiness-v2-crossfile.test.ts:37`, `tests/unit/agent-readiness-wave-h.test.ts:75`), or (b) health loss from other sources — queenlessness, spray drift, or winter feed deficit (`bees.ts:683,760-770,886-905`) — which briefly reopens growth at a still-tiny rate. Nothing in a normal 365-day season creates a Varroa problem.

## Uncalibrated / dead supporting data

- `apiary.json` provenance is `{"source":"estimate","confidence":"low"}`. The calibrated band `CALIBRATED_APIARY.varroaEfficacyPct: {min:80,max:95}` (`src/farmbench/engine/calibrated-livestock.ts:283-291`) is never read by the live treatment path, which uses the raw catalog 0.83/0.92; `varroaWithdrawalDays: 56` and `varroaTreatmentCentsPerHive: 800` are likewise unused. These are advertised in [[lat.md/livestock#Livestock and apiary#Apiary]] as "calibrated Varroa treatment economics" but are re-export-only (see F-03).
- `tests/unit/agent-readiness-v2-crossfile.test.ts` and `wave-h` only assert that a manually-set `miteLevel` is *observed*; no test asserts that a season of neglect produces mite growth, seasonality, or colony loss.

## Fix pointer

See F-01 and F-02 in [findings-and-fixes.md](findings-and-fixes.md): add a warm-brood seasonal multiplier to the `miteGrowth` passed at `bees.ts:754` (e.g. driven by day-of-year/temperature), rebalance `daily_mite_growth` and the health feedback so an untreated colony crosses 0.4 in a warm season, and add a seeded 365-day neglected-vs-treated counterfactual.
