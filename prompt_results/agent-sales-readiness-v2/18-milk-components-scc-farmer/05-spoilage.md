# Stage 5 — Spoilage

**Question:** trace `milkSpoilageShare` from a cold-chain break into lost saleable
volume and money.

## What the source shows

- `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare(tankTempC, hoursUncollected)`
  returns 0 at or below the 4 °C safe max or with no hours, and otherwise
  `min(1, warmth × hours/12)` where warmth scales from 4 °C to the 9 °C full-dump
  point.
- At the milk sale (`tools/livestock/registry-livestock-sales.ts`):
  `tankDumpShare(tankTempC)` reduces revenue (and returns `COOLER_FAILURE` at
  full dump), then `milkSpoilageShare(tankTempC, daysUncollected * 24)` is
  applied and reported as `milkSpoilageShare` in the result.
- `#dairyTankTick`/`#nextTankTempC` advance tank temperature each Night and
  `#tankDumpNotice` raises `WARM_TANK`/`COOLER_FAILURE`.
- The milk outlet gate (`#milkOutletBlock`) grades temperature, SCC and
  antibiotic truth once for the processor and alternate outlets.

## Verdict

**Works.** A warm tank reduces settled revenue and can zero the sale; spoilage is a cash effect, not a warning.

## Evidence

Source-verified: `engine/dairy-operations.ts#milkSpoilageShare`,
`#tankDumpShare`, `#dairyTankTick`;
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
