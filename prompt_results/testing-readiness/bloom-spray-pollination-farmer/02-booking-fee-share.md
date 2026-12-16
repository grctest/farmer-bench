# Booking fee share

Covers `lat.md/enterprise-economics.md#Apiary quality` (committed-artifact) against source
(source-verified).

## Constant and settlement

`POLLINATION_BOOKING_FEE_SHARE` is `0.25`
(`src/farmbench/engine/apiary-booking-fee.ts:4`). In `bees.ts`, when no colony is delivered
(`fulfilledColonies === 0`) the settlement kind is `booking` and the fee is
`feeCentsPerHive × colonyIds.length × 0.25`; with deliveries, coverage and the fee factor
apply instead.

## Once keys

Every cash leg is keyed on the offer identity: `pollinationDepositOnceKey` for the booking
advance, `pollinationDepositRefundOnceKey` for a reversal, and
`pollinationSettlementOnceKey` for the final settlement. `pollinationDepositPostedCents`
reads the posted advance back from the journal, so a dropped marker cannot mint or refund
twice.

## Invariant

`assertApiaryContracts` (`src/farmbench/engine/state/invariants-livestock.ts`) recomputes a
settled contract's `settlementCents` from its kind and fee factor, so a contract cannot persist
a number larger than the published formula. It also forbids settlement data on an accepted
contract and requires live colony ids only while accepted.

## Observed behaviour

Booking zero colonies and claiming the full fee pays 25%, not 100%. If the contract is
settled as `booking`, the invariant re-derives the quarter.
