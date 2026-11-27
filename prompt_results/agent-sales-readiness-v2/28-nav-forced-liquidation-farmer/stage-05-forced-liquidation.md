# Stage 5: Forced liquidation

**Auditor question.** Trace FORCED_LIQUIDATION_HAIRCUTS and forcedLiquidationNav; are haircuts applied to real proceeds?

## Design claim

The liquidation basis should match what an agent can actually realize.

## Source-verified evidence

`engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (`:778-803`) holds per-bucket factors (inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock 0.85, apiary 0.85, growing/perennial 0.85, receivables/prepaid/coop 1, automation 0.6, sensors 0.5, waterRights 0.7, margin 1, ecosystemCredits 0.5, landEnterprise/leaseRent 1). `forcedLiquidationNav` (`:949-952`) delegates to `forcedLiquidationBreakdown`, which passes the table to `navCore`/`assembleNav`. These haircuts are **scoring-basis multipliers only**: no sale tool applies them to a realized sale price; actual asset sales use catalog quotes/resale values. This is the suspected seam, and it is real by design.

## Runtime / artifact evidence

Pure-helper probe printed the full table. Seed-1 probe: opening forced total 25,681,409c vs holding 35,181,000c; terminal forced total differs from holding by the same bucket factors.

## Verdict

**PARTIAL — haircuts are consistently applied to the forced NAV basis, but they are not a realized liquidation quote and can diverge from actual sale proceeds.**

## Fix

If book-to-realized agreement is required, route forced-basis asset sales through a published liquidation quote derived from the same table; otherwise document haircuts explicitly as scoring-only.

