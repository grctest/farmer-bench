# Stage 3 - Reserve gate

Question: `auctionMeetsReserve` - does a failed reserve actually block settlement?

## What works

- `auctionMeetsReserve(grossCents, reservePriceCents)` returns true when no reserve is set and otherwise requires `gross >= reserve` (`src/farmbench/engine/machinery.ts:2102-2116`); both inputs are validated.
- `settle_machine_auction` calls it on the engine gross and, on failure, writes the listing status `not_sold` with the realised gross and returns `sold: false`, `reserveMet: false`, `reason: 'reserve_not_met'` - no cash, no ledger entry, no machine removal (`src/farmbench/tools/registry/machinery-auction.ts:222-250`).
- A `not_sold` listing cannot be settled again (`NEEDS_RELIST`, `machinery-auction.ts:148-158`), so a failed reserve cannot be retried for free.
- Reserve basis is explicit: gross hammer, not net of commission/transport (`reserveBasis: 'gross'` in both listing and settlement payloads).

## What is broken or missing

- A reserve equal to the gross hammer clears, but after 3% commission + 15,000c transport the net proceeds can be below the reserve. The tool description states the gross basis, so this is documented rather than a bug; an agent should set the reserve on the net it wants.
- The reserve-failure response uses code `OK`; the only signal is `sold: false`. This is explicit in the data but easy to miss when an agent checks only the code.

## Fix

Optional ergonomics: return a distinct code (e.g. `RESERVE_NOT_MET`) for the not-sold outcome. Documentation of the gross basis is already correct.
