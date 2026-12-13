# Stage 5 - Profit

Does the decayed grade settle at a lower price through every outlet, with a fixed-seed
clamp counterfactual?

**Verdict: YES on price, NO on the counterfactual.**

## Grade reaches price

- `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts`, lines 21-65) prices the
  produce grades emitted by the holding path: `immature` 0.2, `chilled` 0.25, `rotted` 0.4,
  plus `B` 0.1 and `C` 0.28 from bruise/chill ceilings.
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts`, lines 1383-1463) applies the
  persisted bruise/chilling truth as a grade cap before any outlet sees the lot.
- `spotQuoteForLot` / `settledLotPriceCents` use the graded quote, and `sellSpotLot`
  validates against it (`src/farmbench/engine/markets.ts`,
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`). NAV values the lot at
  the decayed `valueCents` in `src/farmbench/engine/scoring.ts#computeNav`.

## Magnitude

`produceHoldingLoss` is at most 0.85 loss, and the grade can drop to `rotted` at 0.2. The
value write-down is applied every Night, so a long-held lot loses both book value and sale
grade. The exact cash delta depends on the crop, the outlet and the day and is
**not re-probed**.

## Counterfactual

There is no paired lens that holds one lot in a cool clamp and an identical lot warm on the
same seed. The agent can manually record two different `hold_produce` readings in two runs,
but no report pairs them or publishes the delta (PRD-05). `hold_produce` also projects the
loss without charging anything, so an agent can read the number but cannot persist a
"simulated clamp" without overwriting the real holding record.

## Caveats

- Because the cooler's own temperature is not applied (PRD-01), the "clamp" arm in any
  manual comparison is really the agent's typed-in reading, not a structure.
- A produce lot with `hold_produce` called before the first stored stamp gets
  `holdingHours = 0` and a projected loss of 0 regardless of real elapsed time (PRD-06).

## References

- `lat.md/enterprise-economics.md#Chains and sale paths` (direct and specialty grade
  gates).
- `lat.md/scoring.md`.
