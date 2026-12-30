# RFV test

## Scope

Does a tested RFV actually change the quote, or is the test an advisory notice?

## Answer: it changes the quote (runtime-probed, seed 1)

- `manage_forage action=test` costs 4,500¢ (`FORAGE_TEST_COST_CENTS`) and sets
  a result after `FORAGE_TEST_TURNAROUND_DAYS` on the `forage` stream.
- On resolution, `advanceForageNight` (`src/farmbench/engine/forage.ts`, the
  `lotsWithResults` block) revalues the provenance lot **and the inventory lot**:
  `testedRfv` is stamped on the inventory row and `valueCents` is rewritten by
  `clamp(rfv/100, 0.6, 1.2)` (base value restored from the prior factor so
  repeat tests cannot compound).
- Probe seed 1, quality-95 lot, day 5: RFV = 92 → inventory `valueCents`
  12000 → 11000 (12 → 11 ¢/kg); `sell_forage` then paid **11¢/kg** for the
  tested lot vs **12¢/kg** for the untested control on the same state.
- A quality-100 lot with RFV = 97 revalued to 12¢/kg (rounding preserved 12) —
  small deltas round away at whole-cent/kg granularity.
- `sell_forage` (`src/farmbench/tools/registry/markets.ts`) also multiplies the
  catalog market quote by `clamp(rfv/100, 0.6, 1.2)` and by `(1 - spoilageShare)`;
  `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`) then takes
  `min(lot value per kg, gradeAdjustedMarketPrice)`. Because the revalued lot
  book value is usually below the market quote, the test's effect is realized
  through the book-value revaluation.
- The `v6.forage` observation shows the effect only indirectly via a changed
  `valueCentsPerKg`; the test record is pruned once resolved
  (`tests.filter(t.rfv === undefined)`), so the RFV number itself disappears
  from `observation.v6.forage.tests` (probe: `[]` after resolution).

## Defects

1. **No RFV surfaced to the agent.** `SaleableLotObservation` has no `rfv` field,
   `v6.forage.lots` has no `testedRfv`, and resolved tests are deleted.
2. **The test is uneconomic for one lot.** At 4,500¢ per test, a +1¢/kg swing on
   a 1,000 kg lot is 1,000¢ — the lab test costs 4.5× the achievable one-lot
   revaluation, and RFV is capped at 100 quality (max ~+8% ⇒ +1¢/kg) so the
   upside is tiny. This is a calibration finding (F-6), not a wiring bug.
3. `testedRfv` is a property of the inventory lot only; `v6.forage.lots` reads
   the provenance `ForageLotRecord.testedRfv` (set at line ~990 of `forage.ts`),
   but the observation mapper drops it.

## Fix

- Publish `testedRfv` on `SaleableLotObservation` and on `v6.forage.lots`
  (`observe.ts` lines ~809-833), and keep the latest resolved test visible
  instead of pruning only on `rfv === undefined`.
- Consider lowering `FORAGE_TEST_COST_CENTS` or widening the RFV band so a test
  can pay back on a real lot.

