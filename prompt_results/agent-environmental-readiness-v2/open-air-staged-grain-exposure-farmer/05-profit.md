# Stage 5 - Profit

Does a fixed-seed rain night show a real bushel loss versus a covered and promptly binned
counterfactual?

**Verdict: REAL LOSS REACHABLE; COUNTERFACTUAL ABSENT; RAIN IRRELEVANT.**

## What the source says

- Any unstored grain/oilseed lot with a recorded moisture loses
  `round(quantity * 0.001 * prep * 1.5 * 1.4)` bushels per Night
  (`src/farmbench/engine/drying.ts`, lines 666-677 and 513-515). That is a real quantity,
  value and grade mutation followed by a `losses`/`inventory` ledger posting
  (`src/farmbench/engine/market-system.ts`, lines 694-773), so it reaches cash-value
  accounting and NAV.
- Rain does not enter the calculation at all. `grainNightShrinkLoss` takes only the lot,
  prep, spread and `stagedOutdoor`; no precipitation, humidity or weather is passed
  (`src/farmbench/engine/drying.ts`, lines 616-622). A rain night and a dry night on the
  same seed produce the same staged loss. This is OAS-02 and contradicts the staging
  premise in `lat.md/weather.md#Daily weather`.
- There is no covered state, so the "covered" arm cannot be expressed (OAS-01); the only
  way to reach multiplier 1 is to bin the grain (or store it in a matching-unit
  structure), which is the "promptly binned" arm.
- Hours staged do not matter: `days` is fixed at 1 and `wetHoldingHours` is ignored on the
  staged branch (OAS-05).

## Magnitude

About 0.21% of staged quantity per Night before prep and storage-sensitive multipliers,
rounded to whole bushels. A 1,000 bu staged lot loses about 2 bu per Night; a 200 bu lot
rounds to 0. The exact cash delta depends on grade, market day and crop price and is
**not re-probed**.

## Why it is not measurable today

There is no two-arm lens that fixes a rain night for one arm and a covered/bin arm for the
other on the same seed. Comparing seeds is not a controlled comparison. This is OAS-07.

## References

- `lat.md/scoring.md`, `lat.md/crops.md#Yield and harvest`.
