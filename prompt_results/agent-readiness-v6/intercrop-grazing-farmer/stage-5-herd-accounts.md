# Stage 5 — Herd accounts

## Scope

Trace grazed feed into `feedReserveKg`/`feedReserveValueCents`, manure into `manureKg` and field N,
then through `allocateSequentialShares`, `reserveCoverageDays` and `advanceHerdForTick`. Verify
`manureHandlingEconomics` has a live caller before treating it as part of settlement.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Feed written | `grazeCoverCrop` adds `consumedKgHa * areaHa` to `feedReserveKg` and `addedFeedKg * 30` to `feedReserveValueCents` | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified |
| Feed consumed | `advanceHerdForTick` → `updateLivestock` consumes `head * feedKgPerHead` per tick (4 ticks/day; `beef_cow_calf` 12 kg/head/day); draws `feedReserveValueCents` proportionally; no ledger entry on consumption | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock.ts#updateLivestock` | source-verified |
| Feed quality from value | `feedQualityFromValue(feedReserveValueCents / feedReserveKg)` → ratio ≥0.9 gives quality 1; grazing credits at nominal 30 c/kg so quality stays 1 | `src/farmbench/engine/livestock-reserves.ts#feedQualityFromValue`, `#NOMINAL_FEED_VALUE_CENTS_PER_KG` | source-verified |
| Reserve projection | `reserveCoverageDays(reserve, dailyNeed)`; `reserveCoverageDaysForHerd` wrapper; used by `reserveQualityReport` and alerts | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#reserveCoverageDaysForHerd`, `#reserveQualityReport` | source-verified |
| Sequential shares | `allocateSequentialShares` is a re-export alias of `allocateProportionalShares` (zero direct callers); shares scarce feed/water proportionally by need | `src/farmbench/engine/livestock-reserves.ts` line ~575; callers in `reserveQualityReport` | source-verified |
| Manure -> herd | `herd.manureKg += manureKgHa * areaHa` (with `manureKgHa = 12 * head * days * fraction`) | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified |
| Manure -> field N | `applyNutrients(field.soil, { nitrogenKgHa: round(manureKgHa * 0.02 * 100)/100 })` | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/engine/soil.ts#applyNutrients` | source-verified |
| Manure pool | Night `advanceManureStorageNight` reads the herd-authoritative `manureReconciliation(state).fillKg` and fills storage; herd `manureKg` is the pool | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`, `#manureReconciliation` | source-verified |
| `manureHandlingEconomics` caller | **live caller exists** in the paid-manure-removal handler; prices handling and clears stored kg | `src/farmbench/tools/livestock/registry-livestock.ts` (~line 3232, paid manure removal) | source-verified |
| Condition/mortality | `conditionDrift` and `dailyMortality` consume the same `feedReserveKg`/quality sufficiency; `settleMortality` posts integer head loss and write-off | `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `#dailyMortality`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | source-verified |
| NAV | `collectRawSums` adds `feedReserveValueCents` to the `inventory` bucket; `computeNav` uses it; no matching liability or expense | `src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav` | source-verified |
| Invariants | `updateLivestock` rejects negative/non-finite reserve quantities and non-safe-integer `feedReserveValueCents` | `src/farmbench/engine/livestock.ts#updateLivestock` | source-verified |

## Key observation

The graze path is the only writer of `feedReserveValueCents` outside `buy_livestock` starter
reserves and the winter top-up. Because it is priced at the nominal 30 c/kg with only a
per-hectare labor debit and no offsetting cost, every graze inflates the `inventory` NAV bucket.
The amount consumed by the herd over the same bout is bounded by `daily_feed_kg_per_head` (beef
12 kg/day), far below the 25 kg/head/day the graze credits as demand, and the field's
`consumedKgHa * areaHa` can be much larger still (see stage 3 arithmetic). This is F-60-01.

The `manureKg` return also overstates by `areaHa`: the formula multiplies a per-head-day figure by
head and days (total kg) and then treats the result as kg/ha for field N and re-multiplies by
hectares for the herd pool.

## Gate result

**Partially functional.** The herd seam wires correctly into `feedReserveKg`,
`feedReserveValueCents`, `manureKg`, `conditionDrift`, `dailyMortality`, `reserveCoverageDays`
and the paid-manure path; the magnitudes are wrong and the NAV credit is unearned (F-60-01).
`allocateSequentialShares` has no direct caller (alias only, Low documentation drift).

