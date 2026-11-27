# Predation coupling — pit-overflow and carcass farmer

## Verdict

**Guarded.** Uncollected carcasses are an explicit term in the disease-introduction multiplier and feed predation attractance; they do not vanish.

## Design intent (lat.md)

- `lat.md/livestock-systems.md#Predation and barn hygiene` (`:105-113`) says `[[src/farmbench/engine/predation.ts#predationIntroductionMultiplier]]` feeds a single multiplier into `[[src/farmbench/engine/livestock-disease.ts#advanceHerdDisease]]`, and that uncollected carcasses add up to `+0.5` attractance while `DISPOSAL_METHODS` scales predation and disease exposure by disposal choice.
- `lat.md/invariants.md#Livestock and community` (`:27-29`) requires persisted apiary/livestock state validation; `assertPredationState` validates the seam.

## Source verification (source-verified)

- `src/farmbench/engine/predation.ts:718-737` — `predationIntroductionMultiplier(herd)` reads `herd.predation`, then computes `(1 + max(0, 90-beddingConditionPct)/300 + pestCount*0.01 + uncollected*0.02) × DISPOSAL_METHODS[disposalMethod].diseaseFactor`, rounded to 3 decimals. `uncollectedCarcassCount(herd)` is the carcass term; without a seam the function returns `1` (neutral).
- `src/farmbench/engine/livestock-tick.ts:110` imports the helper and `:906` passes `introductionMultiplier: predationIntroductionMultiplier(herd)` into `advanceHerdDisease` on the live livestock tick — the coupling is wired, not dead code.
- `src/farmbench/engine/predation.ts:595-715` — `advancePredationNight` records kills as `death` movements so the disposal-compounding clock can see them, caps retained events at `MAX_PREDATION_EVENTS` (24), and clears a guardian-walk stamp when a kill empties the dog herd.
- `src/farmbench/engine/livestock-disease.ts` uses `max(1, introductionMultiplier)` in the annual-risk product (`lat.md/livestock-systems.md#Disease and health:25`), so a herd with poor hygiene/untreated carcasses raises infection hazard.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a herd with low bedding, pests and uncollected carcasses returns a multiplier `> 1`; e.g. bedding 50, pests 3, one uncollected carcass and `bury` (disease factor 1) gives `(1 + 40/300 + 0.03 + 0.02) = 1.183`. No probe of this exact arithmetic was run in this audit; the formula is quoted from source.
- **Source-verified:** the multiplier increases the nightly infection draw; a hit stamps severity `0.3`, 14 days and quarantine (`lat.md/livestock-systems.md:25`), which in turn gates sale and can move NAV through health/head loss.
- **Rejection codes:** none on the coupling path; `manage_predation` gates lethal trapping on a permit (`predation.ts#installPredatorControl`) and registers through `predationToolEntries`.

## Gap

No functional gap found. Note the multiplier is only active when the herd has an optional `predation` seam (`registerPredation`); a run that never opts in keeps the legacy disease path. That is the documented opt-in design, not a bypass by the persona.

## Fix direction (prose only)

None required. Optional readability improvement: publish the derived multiplier and its components in `get_predation_status`/`ApiaryObservation`-style readouts so an agent can see why an infection hazard rose, mirroring the labelled estimator/readout pattern in `manage_manure status`.
