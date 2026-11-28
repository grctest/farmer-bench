# Booking fee share — bloom-spray pollination farmer

## Verdict

**Guarded.** Only the documented fraction of the pollination fee is payable before delivery.

## Design intent (lat.md)

`lat.md/enterprise-economics.md#Apiary quality` describes the pollination booking-fee fallback; prompt §3.2 requires `[[src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE]]` to pay only the documented fraction before delivery.

## Current-source verification

- **runtime-probed** `POLLINATION_BOOKING_FEE_SHARE` → `0.25` (`apiary-booking-fee.ts:2`).
- **source-verified** `bees.ts:1531-1535` applies the share when no colonies were delivered; `state/invariants-livestock.ts:575` re-derives the settled amount from state, so a caller cannot post a full premium through an argument.
- **source-verified** `market-sale-paths.ts:205` `settledLotPriceCents` is the shared price authority used by the sale handler.

## Observed state changes / rejection codes / score effects

- **source-verified:** a signed contract with zero deliveries settles at 25% of the booked fee; delivering colonies lifts the payable toward the full fee subject to breach/grade factors.
- **Rejection codes:** none at fee calculation; contract-state errors (`UNKNOWN_RECORD`) are separate.
- **Score effect:** no full premium without delivery; NAV/cash reflect the capped settlement.

## Gap

No functional gap. The constant is runtime-probed this pass, closing the prior evidence-labelling caveat for the sibling forward-floor constant set.

## Fix direction (prose only)

None required.

**Evidence: runtime-probed + source-verified.**
