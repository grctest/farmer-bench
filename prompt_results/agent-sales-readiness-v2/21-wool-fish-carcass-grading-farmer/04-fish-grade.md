# Stage 4 — Fish grade

**Question:** find live callers of `fishGrade`; does the grade change price or
buyer acceptance?

## What the source shows

- `src/farmbench/engine/animal-enterprises.ts#fishGrade(healthPct)` returns
  `A`/`B`/`C` from pond health.
- Live callers: `#harvestFishPond` (stamps the lot grade at line ~1334), the
  observation/alerts readouts (`observe-alerts.ts`, `observe.ts`), and the pond
  status.
- At sale, `#fishLotConsumptionBlock` refuses grade `C` (`UNSOUND_LOT`, enabling
  `manage_fish_pond`), and `#sellFish` prices with
  `FISH_GRADE_MULTIPLIER[lotGrade]` against `fishProvisionalPrice()` before the
  shared settlement helper. So the grade changes both acceptance and price.
- Later pond health changes do not retroactively regrade harvested lots (the
  grade is stamped at harvest).

## Verdict

**Works.** Grade is persisted on the lot, gates the sale, and scales the quote.

## Evidence

Source-verified: `engine/animal-enterprises.ts#fishGrade`, `#harvestFishPond`,
`#sellFish`, `#fishLotConsumptionBlock`.
