# Stage 5 - Booking, lead time and capacity

Verdict: **Partially functional** (BEE-04: a next-year contract reserves colonies now).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Offer id format and uniqueness | `POLL-<year>-<field>-<start>-<end>` or `POLL-<year>-<start>-<end>`; the year is bumped past an existing contract | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:136-205` |
| Capacity = living, unreserved colonies | filters population > 0, health > 0, not reserved for the offer year | source-verified: `registry-apiary-contracts.ts:139-157,436-447` |
| `max_colonies` 30 | apiary ownership is capped at `rules.max_colonies` when buying/creating colonies; offers do not re-cap | source-verified: `src/farmbench/tools/livestock/registry-livestock-bees.ts:285-289` (BEE-05) |
| `hiveCount` positive integer | `VALIDATION_ERROR` otherwise | source-verified: `registry-apiary-contracts.ts:430-437` |
| Over-capacity rejected | `OVER_CAPACITY` when `hiveCount > maxHives` | source-verified: `registry-apiary-contracts.ts:438-443` |
| At most one contract per target year | the offer year is bumped when a contract exists; `DUPLICATE_YEAR` | source-verified: `registry-apiary-contracts.ts:155-165,330-380,452-470` |
| Double-booking the same colonies across years | **not prevented**: the reserved set is filtered by `offer.yearIndex`, so a next-year contract can name the same colonies | source-verified: `registry-apiary-contracts.ts:139-157,436-447` (BEE-04) |
| Reservation scope | `isColonyReservedForPollination` ignores year/window, so colonies are locked from disposal/sale as soon as any contract is accepted | source-verified: `src/farmbench/engine/bees.ts:778-792,2046,2110` (BEE-04) |
