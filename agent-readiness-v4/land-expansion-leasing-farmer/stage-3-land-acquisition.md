# Stage 3 — Land acquisition (v4)

**New caveat.** Land sales now refuse parcels under a recorded lien (`SALE_REQUIRES_LIEN_RELEASE` in `src/farmbench/tools/registry/leases.ts`), so an agent must call `release_lien` before selling encumbered land.

**Works.** `buy_land` produces a farmable field that `plant_field` can target (LE-02 FIXED; `src/farmbench/engine/scheduler/capacity.ts:55`), with soil texture, closing costs and capital-gains posting (`src/farmbench/tools/registry/leases.ts:45,52,102,213,360`, LE-08 FIXED). **Fixed since v3:** a sale-lot auction reserve is divided by `parcel.acres` before `settleLeaseAuction` (`src/farmbench/tools/registry/land-auctions.ts:292-298,352`), removing the ~38× fair-value clearing demand (NEW-2). Losing an auction is a clean `AUCTION_${reason}` rejection (LE-17 FIXED).

**Residual.** Auction-closing deadlines still do not appear in briefing (LE-07). No dedicated expansion driver publishes an acquired-acres result (LE-16). Source-verified, runtime not re-probed.
