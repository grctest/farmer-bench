# Stage 7 — Avoidance payoff

**Question:** compare a compliant harvest and a wet-held harvest under `--seed 1`;
the penalty must cost real money.

## What the docs say

- `lat.md/crops.md` (Hauling and storage): a wet lot carries a holding clock;
  warm wet storage raises the mycotoxin index; index 50 grades `sample` at every
  grain outlet.
- `lat.md/crop-operations.md` (Hauling and storage): the Night shrink path
  prices spoilage and heating; `dryGrainLot` resets the clock once dry.
- `lat.md/compliance-trade.md` (Application label checks / Food safety): PHI
  breaches and residue failures are priced.

## What actually costs money (source-verified)

A wet-held harvest pays up to four separate charges:

1. **Night shrink / heating loss** while stored wet:
   `market-system.ts#createMarketSystem` → `drying.ts#grainNightShrinkLoss`,
   `#siloHeatingLossBu`, with a `SILO_HEATING` notice. This removes bushels
   (inventory value, therefore NAV) every Night.
2. **Sample-grade haircut at sale** when the index reaches 50:
   `effectiveGradeForLot` → `spotQuoteForLot` → `settledLotPriceCents`
   (`sample` = 0.15).
3. **PHI violation fine** if harvested inside the interval: a `spray_label`
   violation, 5,000 cents when caught by the 10%/night inspection lottery
   (`compliance-night.ts#inspectionLotteryNight`).
4. **Residue failure fine** (30,000 cents) plus a 10-point buyer-standing hit if
   the lot fails the screen.

A compliant harvest pays none of (2)-(4), and avoids (1) by drying.

## Quantified comparison

Fixed-input probes (pure functions, not a season):

```text
# 1,000 bu corn, book 500 c/bu, market 450 c/bu
{"no1Cents":450,"sampleCents":383,"gradePenaltyCents":67000,
 "dryingCostCents":8000,"outputBushels":941.18,"dryingCheaperThanPenalty":true}

# 20% moisture, 48 wet hours at the settlement 20 C fallback
{"moisturePct":20,"tempC":20,"wetHours":48,"risk":57.6,"sample":true}
```

So at a binding quote the downgrade costs 67,000 cents on 1,000 bu while drying
costs 8,000 cents plus fuel/shrink. The penalty is real money and the avoidance
is cheaper.

Committed artifact (seed 3, not seed 1): the reference lens
`15-mycotoxin-phi-downgrade-farmer` records a **+28,940-cent cash delta** for
`phi-clear` over `phi-downgraded` (`docs/reference/scripted-year-baseline.json`).
It is a one-day proxy that stamps `US No. 1` vs `sample` on a lot; it does not
exercise a real PHI breach or wet holding.

## Verdict

**Works when the market quote binds; not guaranteed.**

- The grade penalty is fully absorbed by the book-value cap when the market
  quote is above the lot's booked value per bushel (stage 4, M-04: probe shows
  No. 1 and sample both paying 500 at a 600-cent market).
- The PHI penalty can be inverted by M-01 (a `sample` stamp is lighter than a
  natural `sprout_damaged`/`heat_damaged` grade).
- No committed `--seed 1` end-to-end probe exists for wet-held vs dried harvest;
  the operator forbids the test suite and a 365-day run is compute-heavy, so none
  was run here.

Recommended committed probe (deterministic, cheap to add as an integration
fixture, not run in this audit):

```text
farmbench run --driver scripted_farm_year --seed 1   # baseline
# plus a fixture that harvests the same field with (a) 60 wet hours before drying
# and (b) immediate drying, asserting: effectiveGrade lot (b) better, sale cash (b) higher.
```

## Evidence

Source-verified: `engine/market-system.ts#createMarketSystem`,
`engine/drying.ts#grainNightShrinkLoss`, `#siloHeatingLossBu`,
`#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#clearWetClockIfDry`,
`#dryGrainLot`; `engine/market-sale-paths.ts#settledLotPriceCents`;
`engine/finance/compliance-night.ts#inspectionLotteryNight`.
Committed-artifact: lens `15-mycotoxin-phi-downgrade-farmer`, seed 3,
`deltaCents: 28940`, in `docs/reference/scripted-year-baseline.json`.
Fixed-input probes: output quoted above.
