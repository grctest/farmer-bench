# Stage 7 — Long-season accumulation: does a fixed-seed year of conversions avoid fractional or unsafe values?

**Question.** Over a full 365-day season of accumulated conversions, mass deductions and partial sales, do inventory quantities stay bounded and exact, or do fractional/unsafe values accumulate?

Per the operator brief, no season simulation was run. The evidence below is a static trace of the accumulation mechanisms; each claim names the writer and its live caller chain.

## What works

- The post-harvest processed-mass map is bounded to the newest three day keys inside a seven-day window: `src/farmbench/engine/postharvest.ts#pruneProcessedDays` (305-332) with `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` (191), enforced by `src/farmbench/engine/state/invariants-extra.ts` (155-163). It cannot grow across the year.
- Value-added processing keeps at most `MAX_PROCESSING_BATCHES = 24` batches and `MAX_PROCESSING_LINES = 6` (`value-added-processing.ts` 288-291), and batch ids come from a persisted high-water sequence.
- Ledger cents are exact integers (every posting validated, balances overflow-checked), so money does not drift over a season.
- Harvest mint is integer (see [02-unit-conversion.md](02-unit-conversion.md)), so lots start the season exact.

## What is broken or missing

### M4 (Medium) — `consumeInventoryQuantity` leaves dust lots, and nothing cleans them up

`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (873-917):

- `take = Math.min(quantity, lot.quantity)` (890).
- The lot is removed only when `take >= lot.quantity` exactly (891-892). There is no epsilon.
- Otherwise it writes `quantity: candidate.quantity - take` (904). A binary64 subtraction that should be zero can leave `1e-13`, and a fractional sale of a fractional lot can leave any small positive residue.

Callers include every outlet listed in [05-guard-invocation.md](05-guard-invocation.md) (markets, value-added, forage, perennial blocks, flower enterprise, diversified enterprises, specialty markets). The inventory array has no length cap in the hub (no `MAX_INVENTORY` guard exists), and the observation slices are bounded (`SALES_SLICE_LIMIT`, `MAX_STORAGE_SLICE_ROWS`), so dust lots can crowd live lots out of what the agent sees. Each dust lot also carries a `valueCents` residue that is rounded to zero or a few cents.

### M3 (Medium) — Night bin shrink rounds to the lot's native unit, so `t`/`short_ton` root lots lose nothing

`src/farmbench/engine/market-system.ts#createMarketSystem` calls `grainNightShrinkLoss` (665) and applies `quantity = Math.max(0, lot.quantity - loss - heatingLossBu)` (683).

`src/farmbench/engine/drying.ts#grainNightShrinkLoss` (726-757) returns `Math.round(base.loss * multiplier)` (754). For root weight units, `grainNightShrinkLossBase` (648-669) calls `binSpoilageLossByUnit` (`storage-logistics.ts` 1289-1310), which converts the lot to hundredweight (1297), computes an integer cwt loss, and converts back with `rootQuantityFromCwt` (1305).

Worked example, 35 `t` sugar beet (all constants source-verified):

1. `rootQuantityCwt(35, 't') = 771.61791 cwt`.
2. One night at rate 0.001: `grainQualityDecayBu ≈ Math.round(771.6 × 0.001) = 1 cwt`.
3. `rootQuantityFromCwt(1, 't') = 1 / 22.046226 = 0.04536 t`.
4. `Math.round(0.04536) = 0`.

The lot never shrinks, so step 2 repeats identically every night: zero loss for the whole season. For `short_ton`, 1 cwt = 0.05 → also rounds to 0. Only `cwt` lots price the loss. Small `kg` lots have the same failure through `grainQualityDecayBu`'s `Math.round` when `quantity × rate < 0.5`.

### Fractional residues accumulate in lots and seams

- Post-harvest remainder and graded quantity are fractional for cwt/t/tonne/short_ton (H2 in [04-money-postings.md](04-money-postings.md)).
- Care feed (`care.ts` 675) and consultation rations (`consultation.ts` 1010) keep two-decimal kg remainders; repeated feeding leaves progressively smaller lots.
- `processedKg` sums fractional `consumedKg` per line per day (`postharvest.ts` 723); the map is bounded, but its values are floats, and `remaining = capacityKgPerDay - processed[lineId]` (566-569) can be `1e-12` instead of zero, allowing a zero-value processing pass or a capacity refusal depending on the direction of error.

### Truncated unit constants

`CWT_PER_TONNE = 22.046226` (`storage-logistics.ts` 132) is not the exact pound-derived value; each t↔cwt round trip carries a small bias that compounds across repeated capacity checks and decays.

## Fix

1. In `consumeInventoryQuantity`, treat `lot.quantity - take <= EPS` as full consumption, drop lots whose quantity or value is below a published epsilon, and add an invariant that every positive lot exceeds that epsilon.
2. Keep storage loss in a fine internal unit (kg or cwt) or persist an accumulated fractional residue on the lot; round only at the money/display boundary. Alternatively apply stochastic rounding seeded from the run so a season's expected loss is preserved.
3. Represent continuous inventory masses on a fixed decimal grid (for example integer milligrams or grams) and convert at the UI boundary, so repeated arithmetic is exact.
4. Derive `CWT_PER_TONNE` from `core/units.ts` instead of a truncated literal.
