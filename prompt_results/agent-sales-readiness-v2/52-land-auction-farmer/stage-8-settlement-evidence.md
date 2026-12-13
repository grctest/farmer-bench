# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- Wins settle real value: rent wins create a lease + parcel + field (annual rent obligation), sale wins post cash and a land asset capped at cash paid (`src/farmbench/tools/registry/land-auctions.ts:480-681`). NAV land reads `landMarketValueCents` from the parcel, so a won sale is visible in the score.
- Reserve and neighbour clearing are deterministic functions of persisted state (`lease-engine.ts:756-1000`), so a fixed seed cannot change them (there is no RNG in this path).
- Reserve failures leave state untouched and are explicit.

## What is not established

- **No runtime probe was authorized** for this batch. No `--seed 1` bid was dispatched and no cash/NAV/lease delta was measured. Runtime not re-probed.
- Whether an auction-driven strategy is profitable (bid vs parcel value) is not asserted; the NAV cap at cash paid means no instant NAV mint.

## Fix / next step

When probing is authorized, on `--seed 1`: bid below reserve and assert no state change; bid above the top neighbour and assert cash falls by bid + closing costs, the parcel/field/lease appear, and the lot is `won`; attempt a second bid and assert `AUCTION_CLOSED`.
