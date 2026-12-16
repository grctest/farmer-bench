# Stage 5 - Sealed-bid clearing

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/lease-engine.ts#settleLeaseAuction` (909), `src/farmbench/tools/registry/land-auctions.ts` win branches (494-660).

## What works

- `settleLeaseAuction` compares the agent bid with the reserve and the top neighbour bid and returns `WON`, `BELOW_RESERVE` or `OUTBID` with the full bid list.
- On `WON` the bid tool mutates real state:
  - rent/renewal: creates the lease (`createLeaseAgreement`), adds a leased parcel and a field, and records the won lot (`:494-572`);
  - sale: checks cash for bid + 2% closing, posts a balanced `land` debit / `cash` credit, adds an owned parcel (market value capped at cash paid) and a field, and records the won lot (`:575-660`).
- The lot is stamped `won`, so it cannot be won twice (`AUCTION_CLOSED` on retry).

## What is broken

- `settleLeaseAuction` takes `reserveCentsPerAcre`/`agentBidCentsPerAcre`, but for sale lots the bid tool passes total cents (`land-auctions.ts:430-432`), and the returned `clearingBidCentsPerAcre` is a total. The comparison is internally consistent (both sides total) but the names lie, and a future caller mixing units would clear incorrectly.
- The cleared rent is the agent's own bid (`annualRentCentsPerAcre: bidCents`), not `clearingBidCentsPerAcre` - first-price as labelled `bidSource: 'first_price_sealed_bid'`, but the result also publishes a "clearing" figure an agent may mistake for the price paid.

## Fix

Make the helper unit-explicit (per-acre or total) or convert at the boundary; either settle at the second price or rename `clearingBidCentsPerAcre` to `topBidCentsPerAcre`.
