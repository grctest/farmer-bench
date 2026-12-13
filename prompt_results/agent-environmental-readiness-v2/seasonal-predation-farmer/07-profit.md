# Stage 7 - Profit

Does a fixed-seed 365-day year reward guarding and hygiene and punish exposure
through losses, or is it cosmetic?

Source-only: no season was run for this audit (RULES.md), so this is a
mechanics argument, not a measured P&L.

## What reaches the P&L

- The Night predation draw (seasonal band x seeded pressure x control/guardian
  reduction) can kill head (`predation.ts:925-990`), and the event is recorded.
- Disease introduction and mortality settle in the herd tick, and fox raids are
  written down (`livestock.ts:554-570`).
- Controls (8,000-35,000 cents), hygiene rounds, guardian dogs and housing have
  real costs.

## What is cosmetic or mispriced

1. **A kill does not reduce herd value or post a loss.** Head falls but
   `valueCents` and the ledger keep the dead animal (`predation.ts:968-990`),
   so NAV/profit barely move; a later sale converts the retained value into
   sales margin. Guarding is therefore not rewarded in the score in proportion
   to the animals it saves. Severity: High.
2. **Repeated control purchases stack without a guard** (`predation.ts:406-413`,
   `703-753`), so money spent past the first fence has heavily diminishing
   returns that the readout does not expose as such.
3. **Hygiene's disease benefit is clamped away** (`livestock-disease.ts:294`),
   so part of the care loop pays nothing.
4. **The seasonal counterfactual is a static herd patch.**
   `runner/lifecycle-drivers-environmental.ts` registers
   `seasonal-predation-farmer` through `herdLens` with `HEALTHY` vs `WEAK`
   patches; it does not run a 365-day guarded-vs-exposed comparison. The
   committed reference year is unprofitable (README), so there is no profit
   baseline.

## Verdict

Seasonal pressure is live and the guarding tools are real, but the economic
consequence of a kill is not settled, so the year does not reward protection
the way it should. Predation is consequential for head count, not yet for
profit.

## Fixes

- Settle the kill's book value and write-off (stage 5).
- Reject duplicate controls and publish combined reduction.
- Apply the hygiene multiplier in disease risk (stage 3).
- Add a fixed-seed paired run (guarded vs exposed) asserting the signed NAV
  difference.
