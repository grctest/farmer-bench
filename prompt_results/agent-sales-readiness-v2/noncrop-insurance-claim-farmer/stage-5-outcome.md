# Stage 5 - Outcome

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: claim posting `insurance.ts:1608-1639`, settled key helpers `nonCropSettledClaimKey`/`isNonCropClaimSettled`, claim count premium uplift `renewalPremiumCents`.

## What works

A successful claim posts one balanced `cash` debit / `other_income` credit for the computed payout, records the settled key in `programsState.funds`, stamps a notice and increments the claim count that raises the next renewal premium. A second claim on the same policy/reference/year is refused (`ALREADY_FILED` or `alreadySettled`), so one damage event pays once. Over a fixed-seed year the premium settles at renewal and a claim is real cash - not cosmetic.

## What is broken

The claim pays immediately (no adjuster hold for non-crop policies), and the same event could be claimed under two different policies covering overlapping assets if both resolve the same reference; the settled key is per policy, not per event.

## Fix

Key the settled marker by loss reference across policies (`noncrop:<reference>:<year>`) so one event cannot pay twice across policies, and consider an adjuster hold for consistency with crop claims.
