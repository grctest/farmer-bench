# Stage 06 — Breeding and lifecycle timing (too early / too late)

## Scope

The broiler path runs incubator egg → 21-day `advanceHatcheryNight` → `placeChicks` → a roughly 63-day grow-out to 3.5 kg. Growth uses birth-to-market 3.5 kg in 63 days at FCR 1.8 and mortality 0.0007/day. Verify the 21-day incubation is enforced through the shared hatchery seam (`setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`), that `weightAtAgeKg`/`SPECIES_GROWTH_CURVES` reach 3.5 kg near day 63, that early/late sale consequences are real, that the whole cycle fits 365 days, and that a second batch can start immediately.

**Stage verdict: fully functional (source-verified).**

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Register the poultry seam on a broiler herd | `manage_poultry {action:'register', herdId}` | `poultryToolEntries` | `herd.poultryCycle` (`batches:[]`, 500-egg incubator, 12-batch cap) | `poultryFlockObservation.registered` | none | `src/farmbench/engine/poultry.ts#registerPoultryCycle` | source-verified |
| Set fertile eggs (120¢ each, 85% fertility, cap 500/batch, 12 batches) | `manage_poultry {action:'set_eggs', herdId, eggs}` | `setIncubatorEggs` | `PoultryBatchState` `phase:'incubating'`, `kind:'broilers'`, `eggsSet` | `HATCH_COMPLETE` at hatch; `expectedPlacementDays` in result | debit `livestock`, credit `cash` `eggs*120` | `src/farmbench/engine/poultry.ts#setIncubatorEggs`, `#INCUBATION_DAYS`, `#HATCH_FERTILITY_RATE` | source-verified |
| 21-day incubation enforced before hatch | Night pass | `advanceHatcheryNight` (called from `runNightDomainPasses` in labor-system) | batch stays `incubating` until `clockOrdinal - setOrdinal >= 21`, then `rearing` with `hatched = floor(eggs*rate)` | `HATCH_COMPLETE` notice | n/a | `src/farmbench/engine/poultry.ts#advanceHatcheryNight`, `src/farmbench/engine/labor-system.ts:569` | source-verified |
| Hatch places chicks under housing cap | `manage_poultry {action:'place', herdId, batchId}` | `placeChicks` | `herd.head += hatched`, `valueCents += eggsSet*120`, `avgWeightKg` mixes in day-zero weight, `daysSinceBirth = max(existing,0)` | `HOUSING_FULL`/`HOUSING_CAP_EXCEEDED` + `create_housing` hint; `poultry:place` alert before placement | eggs cost already in `livestock` account; capitalised into herd | `src/farmbench/engine/poultry.ts#placeChicks` | source-verified |
| Growth curve reaches 3.5 kg at day 63 | `manage_livestock action=growth_curve` | `weightAtAgeKg` | `SPECIES_GROWTH_CURVES.broiler` {birth 0.04, market 3.5, market 63 d, FCR 1.8, peak 0.06 kg/d} | `get_herd_status` weight/stage | n/a | `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg` | source-verified |
| Tick growth matches | tick | `finalizeHerdTick` (`feedConversionGainKg`), cap 3.5 | 0.11 kg/d feed / 1.8 FCR = 0.061 kg/d, capped by `cohortGrowthPotentialKg` 0.06 kg/d -> ~3.5 kg by ~day 58 | `get_herd_status` | n/a | `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick`, `src/farmbench/engine/livestock-health.ts#cohortGrowthPotentialKg` | source-verified |
| Batch reaches `finish` after 63 days | Night pass | `advanceLayerProgramNight` | batch `phase: 'finish'` at age ≥ 63; herd `daysSinceBirth` re-stamped from oldest placed batch | `poultry:late-sale` after day 77 | n/a | `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`, `#BROILER_GROWOUT_DAYS` | source-verified |
| Daily mortality baseline | tick (Night) | `cohortDailyMortalityRate` | 0.0007/day × 1.3 near market, settled through `settleMortality` with debt | `get_herd_status` | mortality write-down | `src/farmbench/engine/livestock-health.ts#cohortDailyMortalityRate` | source-verified |
| Too-early sale blocked at processing | `send_to_processing`, `process_livestock`, `process_animal` | `livestockSaleGate` | `BROILER_MIN_MARKET_DAYS = 49` and 90% market weight (3.15 kg) required unless `allowImmatureLiveSale` | `IMMATURE_BATCH` with day/weight remainders | none | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#BROILER_MIN_MARKET_DAYS` | source-verified |
| Too-late sale docked | `send_to_processing`/`process_livestock`/`process_animal` | `applyLateSaleDiscountCents` | late when age > 77 d (`63+14`), 5% `PROCESSOR_LATE_SALE_DISCOUNT_SHARE` | `poultry:late-sale` high alert names `send_to_processing` | payout cut 5% | `src/farmbench/engine/livestock-processing.ts#applyLateSaleDiscountCents` | source-verified |
| Second batch can start immediately | `manage_poultry {action:'set_eggs'}` after sale | `setIncubatorEggs` -> `compactPoultryBatches` | `finish` batches archived on next set; pipeline cap (12) freed | `poultry:next:process` -> `poultry:next:place` | egg cost debited again | `src/farmbench/engine/poultry.ts#compactPoultryBatches`, `#setIncubatorEggs` | source-verified |
| Cycle fits the 365-day horizon | n/a | arithmetic | 21 + 63 = 84 days per batch; up to ~4 batches/year with one flock at the 2,500 cap (0.06 kg/d × 63 + 0.04 = 3.82 kg curve) | n/a | n/a | `INCUBATION_DAYS + BROILER_GROWOUT_DAYS` | source-verified |

## Trace

- **Exposed:** `manage_poultry` (`register`/`set_eggs`/`place`/`status`) and the `poultryNextActions`/`poultryAlerts` feeds. The tool is registered in the `livestock` domain with no `available` predicate (always in M/A/E) and no prerequisite.
- **Reachable:** the incubator is reachable on any broiler herd; `set_eggs` requires the cycle to exist (register first), and eggs cost cash (no free eggs). `placeChicks` requires a `rearing` batch with `hatched > 0` and checks the 2,500 species cap and the assigned housing capacity.
- **Executed:** `advanceHatcheryNight` is called by `runNightDomainPasses` in `src/farmbench/engine/labor-system.ts:569`; `advanceLayerProgramNight` follows (line 570) and performs the `rearing -> finish` transition and the age re-stamp. Both are reached from the Night clock via the labor system.
- **Effective:** the batch gains real head/weight/age; the 21-day and 63-day windows are enforced by persisted set/placement dates, not caller arguments. A short `set_eggs` batch retains its `eggsSet` value after hatch; placement is what raises head.
- **Observable and recoverable:** `poultryAlerts` publishes placement-due (high), hatch-due (medium), late-sale (high, names `send_to_processing`), plus `poultryFlockObservation` (registered, days-to-molt for the broiler grow-out); `poultryNextActions` publishes a "finished -> send_to_processing" action at age ≥ 63 or weight ≥ 98% of 3.5 kg.
- **Settled and durable:** egg cost is capitalised into the herd at placement (`valueCents += eggsSet*120`); a full processing delivery keeps a zero-head herd row when `poultryCycle` exists so the incubator and batches survive; `compactPoultryBatches` archives finished batches rather than blocking the 12-batch cap.
- **Repeatable:** after the first batch is sold, `set_eggs` compacts and accepts a new batch immediately; broiler `daysSinceBirth` re-stamps from the oldest placed cohort each Night, so overlapping batches do not reset age.

## Findings

None for this stage beyond the shared F-04 phase-window prose drift (recorded in stage 03) — the 63-day grow-out and 21-day incubation agree across `BROILER_GROWOUT_DAYS`, `SPECIES_GROWTH_CURVES`, `COHORT_MARKET_WEIGHT_KG`, and the catalog `cycle "~9 wk"`.

## Regression scenarios

- **Positive:** register, set 500 eggs, tick 20 Nights -> still `incubating` (no hatch); tick the 21st -> `rearing` with `hatched <= 425`; `place` -> head rises, weight seeds at 0.04, `daysSinceBirth` = 0; tick 63 days -> `finish`, weight ~3.5 kg.
- **Negative:** `set_eggs` before `register` -> `NOT_FOUND`; `place` before hatch -> `NOT_READY`; `place` when head + hatched > 2,500 -> `HOUSING_FULL` with `speciesCap`; `send_to_processing` at day 20 -> `IMMATURE_BATCH` with remainders; at day 80 -> 5% late-sale dock.
