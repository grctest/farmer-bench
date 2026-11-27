# Stage 6 — Booking-fee fallback (pollination-contract timing)

**Intent.** Does misalignment really collapse settlement to a booking fee?

**Source-verified chain.** When `fulfilledColonies === 0`, `bees.ts:1531-1535` pays `round(feeCentsPerHive * colonyIds.length * POLLINATION_BOOKING_FEE_SHARE)` with `settlementKind:'booking'`. `POLLINATION_BOOKING_FEE_SHARE = 0.25` lives in its dependency-free module (`apiary-booking-fee.ts:2`) and is re-exported by `bees.ts:370`. The settlement note records why (`:1545-1547, 1572-1580`): no flowering overlap vs no live colony, and flags an offered-risk mismatch. `state/invariants-livestock.ts:575` re-derives `settlementCents` from the persisted kind/fee factor, so the share cannot drift. Delivery basis and dock share are persisted (`:1563-1571`).

**Verdict:** the fallback is live, cash-bearing and invariant-checked; misaligned rentals are punished by losing 75 % of the fee. No finding at this stage.
