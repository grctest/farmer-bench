# Stage 5 - Profit

Does a fixed-seed wet year show a real standing or compliance cost versus a contained yard
counterfactual?

**Verdict: NO.** There is no realized cost and no counterfactual.

## Mechanism today

With the only Night caller hardcoding `contained: true` and `yardRunoffTowardDitch: false`
(`src/farmbench/engine/scheduler/index.ts`, lines 2234-2241 ->
`src/farmbench/engine/automation.ts`, lines 287-404), yard runoff produces:

- no contamination risk,
- no ditch routing,
- no notice,
- no complaint or standing hit,
- no fine or ledger posting.

A wet year and a dry year are identical for yard runoff. The only related money is field drainage maintenance and waterway sediment (`waterwaySedimentLossForField`), which are driven by field drainage condition, not by yard containment.

## Counterfactual

There is no contained-vs-uncontained arm, and no containment state to switch, so the
comparison cannot even be expressed. This is YRD-05.

## What a working version would show

With YRD-01/YRD-03 fixed, a wet year on an uncontained yard would raise `contaminationRisk`
(0.3 base plus rain/50), file a neighbour runoff complaint, and cut community standing; a
contained yard would keep routing at zero but pay a containment capital/upkeep cost. The
exact cents delta is **not re-probed**.

## References

- `lat.md/community-welfare.md#Community standing`, `lat.md/scoring.md`.
