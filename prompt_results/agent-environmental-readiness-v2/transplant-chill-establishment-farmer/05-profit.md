# Stage 5 — Profit

**Question.** Does a fixed-seed cold night show a real yield and cash loss versus a warm
counterfactual?

**Runtime note.** Per the operator constraint, **no fixed-seed dispatcher probe, test or CI check was
run**. The chain below is static file/symbol evidence only; the size/sign of a seed-1 cold-night
delta was not re-probed.

**Intended behavior (docs).** Root `README.md` says the same deterministic simulation settles every
decision and a run is scored on net asset value. `lat.md/enterprise-economics.md#Ancillary income`
sets the cash-accounting frame (nursery plug cost is a real debit). `lat.md/crops.md#Yield and harvest`
ties potential to settled lot value.

## What works (static, source-verified)

- **The cold signal is seeded and replayable.** `src/farmbench/engine/transplants.ts#transplantWeatherFactor`
  and `#transplantEstablishmentPreview` derive `tMinC` from `weatherForRunDay({ seed, day, yearIndex })`;
  `src/farmbench/core/rng.ts#uniform` and `src/farmbench/engine/weather.ts#weatherForRunDay` make the
  same seed/day reproducible.
- **A real cash commitment exists.** `#raiseTransplants` posts `seed` debit / `cash` credit of
  `cells × costPerCellCents` through `src/farmbench/engine/ledger.ts#postLedgerEntry` and updates
  `finance.cashCents`. The hand-off itself books no second seed lot.
- **A real yield/value consequence exists.** Cold → `transplantHealthPct` → `populationFactor` →
  `yieldPotential` (`src/farmbench/engine/yield.ts#yieldPotential`) → `biologicalYieldPerAcre` →
  `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts`) → `computeNav` `growingCrops`
  bucket (`src/farmbench/engine/scoring.ts`), and at harvest into graded lots whose payable price is
  the engine quote (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `src/farmbench/engine/markets.ts#sellSpotLot`). This is state mutation plus settlement, not a
  notice-only result.
- **The warm counterfactual is representable in code.** A full-health batch on a night above 5 °C
  yields `weatherFactor = 1`, no `transplantHealthPct` marker, and a full population factor; the cold
  arm yields `0.9` and a 10% population haircut. The two paths diverge at `useTransplantBatch` and
  converge again at the same yield/NAV authorities, so a paired run would be comparable.

## What is broken or missing for an AI agent

- **No paired cold/warm transplant lens (F4).**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` lists
  `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade`;
  `#PAIRED_ENVIRONMENTAL_LENSES` contains crusting, heat, frost, hail and pest proxies, and
  `#V6_PERSONA_LENSES` has no transplant/chill entry. A repository search finds no cold-versus-warm
  transplant counterfactual, so the committed reference artifact carries no evidence for this lens.
- **The dominant priced leg in the default (zoned) path is the population haircut, not the bonus.**
  Because of F1 the banked bonus is ~0.02% instead of ~2%, so a paired cold/warm run would mostly
  measure the health/population leg. The lens as worded ("cut the establishment bonus") is not the
  mechanic actually being tested.
- **The factor's step shape hides part of the cold.** For pumpkin a −2 °C night and a 2 °C night both
  give `0.9`; a 5 °C and 20 °C night both give `1`. An agent cannot see a monotonic cold gradient to
  plan against, and the 2-decimal bonus rounding can erase the difference entirely (F3).
- **No runtime evidence in this audit.** Whether a fixed seed such as `1` actually presents a cold
  night inside a realistic 21–35 day transplant window was not re-probed; only the deterministic
  plumbing is established here.

## How to fix

- Add a `paired-transplant-chill-farmer` spec to
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#PAIRED_ENVIRONMENTAL_LENSES`: same seed,
  same nursery batch and field, careful arm plants on a night whose seeded minimum is above 5 °C,
  control arm on a night at or below 0 °C, metric `nav` (or `cash` after selling the harvested lot),
  asserting `careful − control > 0`; then regenerate the committed reference artifact with
  `scripts/check-reference-year.ts`.
- Add a static invariant (no runtime provider needed) tying
  `transplantWeatherFactor(seed, warmDay) > transplantWeatherFactor(seed, coldDay)` for a seed whose
  generated minima straddle a threshold, so a helper regression cannot silently zero the lens.
- Fix F1/F3 first so the paired delta reflects the bonus as well as population.
