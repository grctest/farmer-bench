# Stage 6 - Booking-fee fallback: does misalignment collapse settlement?

Verdict: **WORKS** for crop-window contracts; **PARTIAL** for the calendar fallback.

## Evidence

- `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`apiary-booking-fee.ts` 4), re-exported
  from `bees.ts` (473).
- With zero delivered colonies the settlement is the 25% booking fee
  (`bees.ts` 1762-1771), with kind `booking`; the acceptance deposit is exactly
  that share (`registry-apiary-contracts.ts` 467-469), so the final night
  payable is usually zero and the beekeeper keeps the deposit already received.
- `lat.md/livestock.md#Pollination booking-fee fallback` documents the same
  rule and says the invariant re-derives `settlementCents` from the kind and
  fee factor.

## What is broken for an agent

1. The calendar fallback offer has no `fieldId`
   (`registry-apiary-contracts.ts` 194-207). At acceptance no seams are written
   (`508-519` skip when `offer.fieldId === undefined`), so delivery is judged
   against `contract.fieldId ?? a colony seam field` (`1700-1706`). If the hives
   are unseamed, no colony can ever be delivered and the contract always
   settles at the booking fee, even in a perfect season. See F38-08.
2. The fallback offer is unacceptable while today is inside the nectar season
   (F38-07), so the only acceptable fallback is the pre-season or next-year
   one.
3. The 25% deposit is kept even when the computed delivery settlement is below
   it (F38-06).

## Fix

- For a fallback contract, judge delivery by bloom-calendar overlap on the
  hives' actual forage fields (or require the agent to name a field at
  acceptance), and return the full/partial fee when service was real
  (F38-08).
