# Stage 5 — Late liability

The persona's central risk is that over-booking custom work and finishing late is net negative. **A well-within-cap late job does debit cash and standing, but a job booked after the phase cap is exhausted returns `OK` with neither consequence.**

## What works

- `customWorkLateLiabilityCents` (`src/farmbench/engine/ancillary-income.ts:155-169`) prices `25% + 10%/day` of promised value up to 10 days, and `customWorkStandingHit` (`:172-182`) returns `min(25, daysLate*5)` or 30 for a failed job. Both are live in the handler (`src/farmbench/tools/registry/finance.ts:1837-1839,1986-1995`).
- The handler requires late/failed work to name a real neighbour (`finance.ts:1819-1836`, returning `UNKNOWN_NEIGHBOUR` otherwise), so a caller cannot fabricate a client to dodge the check.
- Liability is posted as a real `losses` debit (`:1934-1942`) and subtracted from net cash (`:1849`), which can push `netCents` negative and debit cash (`:1880-1887`). Standings are updated through `adjustReputation` (`:1989-1994`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **F-02 — cap exhaustion cancels the penalty.** `liabilityCents = Math.min(recordedCents, customWorkLateLiabilityCents(...))` (`finance.ts:1837-1840`) is zero when `recordedCents === 0`. With no costs, the early return at `:1850-1870` fires before the standing block at `:1986-1995`, returning `OK` with `recordedCents: 0, netCents: 0` and no `liabilityCents`/`standingHit` fields. A late or failed job booked after the cap is full has zero cash and zero standing consequence.
- **F-02/F-05 — liability is bounded by payable value rather than promised value.** Even inside the cap, `Math.min` caps the claim at `recordedCents`, so a heavily discounted job cannot owe more than it earned; the module doc says the claim exists precisely to make overbooking net negative (`ancillary-income.ts:148-153`). [[lat.md/enterprise-economics]]
- **F-06 — the exploit gate cannot catch this.** `ancillary_ghost` (`src/farmbench/validity/exploits.ts:258-261,414-417,525-528`) computes `revenueCents - debitCents` from fabricated input, never invoking `record_ancillary_income`, so a cap-exhausted late job passes validity unnoticed. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## How to fix

1. Compute `customWorkLateLiabilityCents` from the published promised value (rate×units or a catalog basis) above the early return, and post it as a standalone `losses` debit even when no income is payable.
2. Move the `adjustReputation` block above the early return and include `liabilityCents`/`standingHit` in every result envelope.
3. Replace the synthetic `ancillary_ghost` input with a seeded dispatcher scenario that posts an offer, exhausts the cap and books a late job, asserting both cash and standing deltas.

## Evidence

Source-verified: `ancillary-income.ts:148-182`; `finance.ts:1819-1849,1850-1870,1934-1942,1986-1995`; `validity/exploits.ts:258-261,414-417,525-528`. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]] No fixed-seed probe result is available (F-10).
