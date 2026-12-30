# Gate 3 — Progressive and bounded

**Verdict: PASS, with two unreachable limbs (F-02, F-08).** Nightly degradation accrues
under clamps with integer head and cents; the feed-conversion grade limb cannot bind for
broilers because the curve FCR never reaches its threshold, and `settleMortality` does
not forward crowding/thermal/disease/age into `dailyMortality` so those bands are only
reached through `extraMortalityRate` at much lower weights.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | No direct trigger beyond Gate 1/2; the progressive leg is the Night tick |
| Registration / availability predicate | `advanceSpeciesChoresNight` only runs on `clock.phase === 'night'`; litter decay requires `speciesDetail.kind === 'poultry'`; heat needs `tMaxC >= 32` |
| Handler | `advanceHerdForTick` / `finalizeHerdTick` (`livestock-tick.ts`), `advanceSpeciesChoresNight`, `advanceDisposalCompounding` (`finance/lifecycle-night.ts`) |
| Engine mutation | litter `max(0, litter − 2)`/night; `healthPct` clamped `[0,100]`; `heatIntakeFactor` clamped `[0.35, 1]` with humidity uplift and airflow/density/water modifiers; `thermalLoadMultiplier` clamped `[0.75, 1.25]`; ammonia capped at `AMMONIA_PPM_CAP = 50`, threshold `25`; mortality debt clamped `[-0.999, 0.999]`; `disposalCompoundCharge` capped `DISPOSAL_COMPOUND_CAP_CENTS`; late-sale discount fixed `5%`; `gradeMultiplier` clamped `[0.25, 1.5]` |
| Scheduler / Night caller | `runNightDomainPasses` (labor-system) → `advanceSpeciesChoresNight`, `advanceHerdIncidentsNight`; `lifecycle-night.ts` → `advanceDisposalCompounding`; `advanceHerdForTick` per phase |
| Persisted state | `litterConditionPct`, `healthPct`, `conditionScore`, `avgWeightKg`, `head`, `tickMortalityDebt`, `disease`, `extendedSystems.disposalCompoundedMovementIds`, `scheduled` row `amountCents` |
| Observation / alert | `HUSBANDRY_DISCIPLINE` notices (capped 3 per herd per tick), `SPECIES_CHORE_MISSED`, `HERD_PREVALENCE`, `HERD_ATTRITION`, `disposalCompoundingPreview` |
| Recovery action | Bounded, once-per-phase: `perform_species_chore manage_litter` (+20 capped 100), `treat` (withdrawal extends 1.5× on overdose), `clean_incident` (per point, integer), `manage_predation action=dispose` |
| Buyer / disposal gate | `gradeMultiplier`; `applyLateSaleDiscountCents`; `meatChickenGrade` FCR bands (unreachable — see F-02) |
| Ledger / NAV settlement | nightly `losses`/`fines` postings; `MANURE-HANDLING` per-head Night charge; `payOrAccrue` cash clamp |
| Exact source symbol | `LITTER_DECAY_PER_NIGHT`/`LOW_LITTER_PCT`/`LOW_LITTER_HEALTH_PENALTY` (`species-husbandry.ts`), `HEAT_BANDS`/`HEAT_INTAKE_FLOOR`/`heatIntakeFactor`/`thermalLoadMultiplier` (`livestock-ration.ts`), `AMMONIA_PPM_CAP`/`AMMONIA_HEALTH_THRESHOLD_PPM`/`ammoniaPpmForHerd` (`livestock-husbandry.ts`), `dailyMortality`/`conditionDrift` (`livestock-reserves.ts`), `disposalCompoundCharge`/`DISPOSAL_COMPOUND_CAP_CENTS` (`livestock-husbandry.ts`), `PROCESSOR_LATE_SALE_DISCOUNT_SHARE`/`applyLateSaleDiscountCents` (`livestock-processing.ts`), `gradeMultiplier` (`market-sale-paths.ts`) |
| Evidence class | source-verified |

## Bounds observed

- Litter: integer 0–100; −2/night; health debit −2 only while `< 40`.
- Heat: intake 1 → 0.7 between 32 °C and 38 °C before humidity/airflow/density/water
  modifiers; floor 0.35; thermal penalty/mortality scaled by `1/thermalFactor` clamped
  `[0.75, 1.25]`.
- Ammonia: `min(50, (stale×30 + crowding×20) × relief)`; health −0.5/day and mortality
  +0.02%/day above 25 ppm — but the stale term reads `predation.beddingConditionPct`
  (F-01), not the litter chore.
- Mortality debt carries fractional head across ticks and is clamped to ±0.999.
- `settleMortality` calls `dailyMortality` with only `head`, `conditionScore`,
  `healthPct`, `feedSufficiency`, `waterSufficiency`; crowding/thermal/disease/age
  inputs fall back to defaults, so the stronger bands in `dailyMortality`
  (`(crowding−0.85)×0.02`, `(thermal−0.5)×0.01`, `disease×0.02`, `+0.002` young stock)
  are unreachable on the live tick (F-08). Crowding enters only as
  `(overstock × 0.005)/365`, thermal as `thermalMortality/4`.
- Disposal compounding: geometric per late day, capped; once-keyed per death movement
  per night.
- Late sale: flat 5% off the settled payout.
- Per-bird FCR grade bands are dead for broilers: `feedConversionAtWeight` returns at
  most `1.8 × 1.2 = 2.16`, under the `2.2`/`2.6` thresholds in `meatChickenGrade`.
