# Stage 2 - Winter survival curve

## What works (source-verified)

- At day 365 Night, each colony is kept or removed by an independent seeded roll against `winterLossFraction({feedDeficitKg, rationKg, miteLevel, queenStatus})` (`bees.ts` lines 1570-1640). The base is the midpoint of `CALIBRATED_APIARY.winterLossPct`, plus 0.2 x feed deficit share, 0.25 x mite share and 0.15 for a queenless colony, capped at 0.9.
- The loss is applied once per year (`winterLossAppliedYearIndex`), a notice reports losses, and dependent contracts are reconciled with deposit reversals.
- `apiaryWinterSurvivors(hives)` is the calibrated expected-survivor midpoint, and it is used in the loss notice text as an explicit advisory ("advisory, removals are per-colony rolls").

## Gaps for an agent

- **The calibrated survivor curve is advisory only**: the actual removals use `winterLossFraction` per colony, which is fine, but the two numbers can drift silently (the base is shared, so drift would need a change in the band or the extra terms) (Low).
- The loss draw is not exposed before the event; the agent sees only winter risk factors (Low).

## Verdict

**Functional in settlement** with the calibrated band as its base.
