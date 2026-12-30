# Stage 5 — Profit

## Scope

Does a fixed-seed cold night show a real yield and cash loss versus a warm counterfactual?

## Direct answer

**Not reachable end-to-end.** A cold night does change the settlement inputs (settlement factor 0.9 vs 1.0, lower population and a lower bonus after rounding), and the counterfactual arithmetic shows a real loss. But no harvest or cash loss can be realized on the current tree because both planting settlement paths throw before creating a stand ([04-stage-consequence.md](04-stage-consequence.md)).

## Fixed-seed counterfactual (seed 1)

`probes/probe-profit-consequence.seed1.ts` uses the actual day-1 hand-off order factors and holds everything except the chill factor constant (same crop, field, hand-off date, seed, soil class and catalog yield):

| Metric (dry bean, 40 acres, 20,000 cells) | Cold hand-off (0.9) | Warm counterfactual (1.0) |
|---|---:|---:|
| Population factor | 0.0042857 | 0.0047619 |
| Seed quality (incl. establishment bonus) | 0.505 | 0.510 |
| Yield potential per acre | 3.6793 | 4.1286 |
| Full-field potential value | 4,121 cents | 4,624 cents |
| Test weight band | 61.0 lb/bu | 61.1 lb/bu |

- Relative yield-potential loss: **10.88%** (`1 - 3.6793 / 4.1286`).
- Potential value loss on this field at the churned batch size: **503 cents**.
- Absolute values are tiny because the 20,000-cell cap leaves the stand at 0.48% of target on 40 acres; the percentage loss is the generalizable number.
- Nursery spend for that batch is `20,000 × 8 = 160,000 cents` ($1,600), so even the warm-night counterfactual is deeply unprofitable (potential crop value ~$46 at the current cell cap). This is a batch-sizing economics problem, not a weather-function problem.

## What would be required for a real cash verdict

1. Fix the two settlement blockers so a stand is created and harvest settles.
2. Re-run a fixed-seed cold-vs-warm hand-off (same day) through harvest and compare lot quantities, expected cash and `computeNav`.
3. Make the batch economics cover the crop target (currently a full 40-acre dry-bean target is 4.2M cells / $336,000; pumpkin is 210k cells / $25,200). Without that, the establishment bonus cannot plausibly pay for the nursery.

## Evidence

- `probes/probe-profit-consequence.seed1.out` (counterfactual, bonus rounding by crop).
- `probes/probe-settlement-blocker.seed1.out` (why cash/harvest is not reachable).
- Source: `src/farmbench/engine/transplants.ts` (`TRANSPLANT_CROPS`, `MAX_TRANSPLANT_CELLS`, `useTransplantBatch`), `src/farmbench/engine/yield.ts` (`yieldPotential`), `src/farmbench/engine/crop-valuation.ts` (`growingCropValueCents`), `src/farmbench/engine/scoring.ts` (`computeNav`).

## Fix summary (economics)

- Fix the settlement blockers first; otherwise the profit loop is unobservable.
- Correct the batch/cell-to-population conversion and cap so a realistic nursery purchase can cover a realistic field.
- Keep the establishment bonus in basis points so a cold night produces a proportional, observable economic loss rather than rounding away.
- Re-probe a complete 365-day season on seed 1 once those land.
