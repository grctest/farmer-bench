# Stage 6 — Booking-fee fallback (pollination-contract timing)

**Intent.** Misalignment should collapse settlement to a booking fee (`lat.md/events-markets.md`).

**Source-verified [S].** `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`apiary-booking-fee.ts`, with `// @lat:` backlink). `bees.ts:1530-1538`: when `fulfilledColonies === 0`, settlement is `round(feeCentsPerHive × colonyIds.length × 0.25)` and `settlementKind: 'booking'`; the `deliveryBasis` explains "no flowering overlap during the rental window" or "no live delivered colony". The constant is invariant-checked at settlement (`:1539-1542`).

**Findings.** No open finding specific to the fallback — the 25 % booking-fee branch is live and applied on misalignment, confirmed this run (previously reported resolved; verified).
