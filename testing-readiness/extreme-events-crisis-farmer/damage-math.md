# Damage math

**Verdict: PARTIAL** — aggregate event loss is bounded, and hail/frost are applied through live paths, but the calibrated loss tiers the prompt names are mostly dead helpers.

Design intent: `lat.md/crops#Yield and harvest` and `lat.md/crops#Planting timing and weather losses` cite `crustingStandFactor`, `frostKillFactor`, `floweringHeatFactor`, `shatterLossFactor`, plus calibrated Plan 29 tiers (`calibratedPlantingYieldFactor`, `crustingEmergenceLossFraction`, `replantTriggered`, `floweringHeatYieldFactor`). `lat.md/events-markets#Markets and risks#Event magnitude and breadth` cites `eventMagnitude`, `EVENT_MAGNITUDE_CEILING`, `stockOutImpact`, `eventLossCents`.

## What the code does

- `eventLossCents` (`src/farmbench/engine/events-breadth.ts:109`) returns `exposureCents × min(1, eventMagnitude(...))`; since `min(1, …) ≤ 1`, the result is bounded by exposure. It is live only for `theft` (80,000¢ exposure) and `fire` (120,000¢) in `createEventSystem` (`events.ts:129-170`). `EVENT_MAGNITUDE_CEILING = 1.5` (`:58`) is **never used** as an applied bound; only `tests/unit/engine/e2-husbandry-followups.test.ts:522` compares against it.
- `eventMagnitude` (`:49`) returns the midpoint of a per-family band or a severity fallback. The 8 calibrated-extreme ids have **no band** in `EVENT_MAGNITUDES` (`:15-45`), so they would fall back to severity values if ever used.
- `stockOutImpact` (`:91`) is a **dead helper** (no callers in `src/`). `summarizeEventBreadth` (`:139`) is live via `get_events`.
- `frostKillFactor` (`src/farmbench/engine/timing-curves.ts:207`) is the only loss factor with a live consumer: `agronomy.ts:899-905` uses local `tMinC` + `frostBufferC` + guard buffer against `hardinessThresholdC`, and a factor ≤0 fails the stand as `killCause: 'frost'` (`:906-908`).
- **Dead calibrated loss helpers** (definition lines only in `src/`): `crustingStandFactor` (`:192`), `floweringHeatFactor` (`:231`), `calibratedPlantingYieldFactor` (`:310`), `crustingEmergenceLossFraction` (`:358`), `replantTriggered` (`:406`), `floweringHeatYieldFactor` (`:457`), `shatterLossFactor` (`:478`), and `hailDamageFactor` (`src/farmbench/engine/yield.ts:267`). `frostKillFactor` appears in validity/metamorphic tests (`src/farmbench/validity/nightly-harness.ts:7`, `metamorphic.ts:19`) in addition to agronomy.
- Hail is applied in agronomy via `hailDamageForField` (`src/farmbench/engine/weather.ts:779`) as a **quality haircut** for mature stands (`agronomy.ts:862-877`) and as a **binary stand kill** for emergence/vegetative stands (`:917-923`). On realism runs the spatial grid also applies a per-cell hail haircut (`src/farmbench/engine/spatial/grid-tick.ts:493`). Flood applies a single `×0.7` quality factor (`agronomy.ts:878`). Shatter reaches harvest through `soybeanShatterBushelsPerAcre` (`src/farmbench/engine/calibrated-weather.ts:414`) in `harvest-moisture.ts`, not through `shatterLossFactor`.
- "Reduce once, not twice": in the standard ruleset a single hail event produces either a kill (young stand) or a quality haircut (older stand), not both on the same stand — but the three distinct hail paths (quality, kill, realism-grid) mean the property is **stage/ruleset dependent, not a global invariant**. Whether any single run double-counts is **needs runtime confirmation** for a crop at the exact stage boundary; no probe planted a stand into an active hail event (seed 1 fired no hail).

## Runtime evidence

From `probe1-events.ts` (pure-helper calls):

- `eventMagnitude('flood','high') = 0.95`; `eventLossCents({flood, high, 1,000,000}) = 950,000` — bounded below the 1,000,000 exposure.
- `stockOutImpact({stock_out, low, daysOut:14}) = {priceMultiplier: 1.75, availabilityPct: 25}` — the helper is callable and sensible, but unused in `src/`.
- `EVENT_MAGNITUDE_CEILING = 1.5` confirmed as a constant only; no runtime multiplication reaches it.

From `probe1-events.ts` / `probe2-incidents.ts`: seed 1 fired no hail, frost, flood or heat event (only forage_failure, breakdown), so no live damage-multiple was observable for those paths.

## Notices / actions / score effects

- Notices: no notice is emitted by the damage helpers themselves; `EVENT_*` notices come from `createEventSystem`, and stand failure shows up as `deathCause` in conduct's `soil.deathsByCause` (`src/farmbench/runner/conduct.ts:214-234`).
- Actions: none for the loss factors — they are engine-internal multipliers, not tools.
- Score effect: yield/quality damage reduces saleable inventory and NAV; no separate "damage response" grade.

## Classification and agent-readiness-v2 relevance

- **Partial**: bounded aggregate loss and live frost/hail paths exist; the calibrated Plan 29 frost/heat/crusting/shatter loss tiers documented in `lat.md/crops#Planting timing and weather losses` are unwired.
- No v2 scenario folder specifically covers damage-math factors; the nearest cross-reference is `agent-readiness-v2/crops-only-farmer/stage-4-tending.md` (work windows and field weather) and `agent-readiness/findings-and-fixes.md` F2 (fixed-cost/yield calibration remains uncalibrated). This audit adds the dead-helper inventory as a new finding.
