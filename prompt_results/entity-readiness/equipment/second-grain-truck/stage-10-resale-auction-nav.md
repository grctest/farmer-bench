# Stage 10 — Resale, auction and NAV value (second grain truck)

Every disposal outlet prices from persisted condition/hours/age and posts one balanced ledger entry.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Resale basis | source-verified | `engine/machinery.ts:400-492` `resaleValueAtCondition` → `realisticResaleValueCents` → `withRecomputedResale`; leased kit prices at 0 (`:482`). |
| Auction math | source-verified | `engine/machinery.ts:1426-1443,1560-1616,1711-1730` 3% commission, 15,000¢ transport, 4%/yr to 0.4 floor, ±10% noise, 7,500¢ relist fee. |
| Handlers | source-verified | `tools/registry/machinery-auction.ts:28-430` list/settle/relist enforce lien release (`SALE_REQUIRES_LIEN_RELEASE`), lease and in-use guards; `tools/registry/machinery.ts:1493-1624` `sell_machine` posts cash/equipment/gain/loss once. |
| Caller-proof price | source-verified | no sale handler reads a caller price; `auctionRealisedGrossCents` draws from the seeded `machinery.auction` stream. |

## Complete trace

- **Exposed** — four distinct, single-registered disposal tools.
- **Reachable** — M/A/E; lien, lease and in-use gates name enabling tools.
- **Executed** — settlement mutates `machinery.machines` and `machineAuctions` once.
- **Effective** — cash and NAV change together; a second settle is `AUCTION_CLOSED`/`NEEDS_RELIST`.
- **Settled** — gain/loss accounts absorb the book-value difference.
- **Repeatable** — listing id is the idempotency key across ticks and years.

## Stage verdict: **Fully functional**

Applicable findings: auction-fee.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
