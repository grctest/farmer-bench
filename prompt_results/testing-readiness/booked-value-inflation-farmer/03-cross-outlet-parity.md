# Cross-outlet parity

Covers `lat.md/marketing-channels.md#Elevator and freight` (committed-artifact) against
source (source-verified).

## One pricing chain

Every crop outlet passes the same persisted lot truth into `settledLotPriceCents`:

- spot / sell tool: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:632`
- elevator: `src/farmbench/tools/registry/logistics.ts:1757`
- specialty: `src/farmbench/tools/registry/markets-specialty.ts:1270`
- market channels: `src/farmbench/tools/registry/market-channels.ts:1204`
- flowers: `src/farmbench/engine/flower-enterprise.ts:560`
- livestock products: `src/farmbench/tools/livestock/registry-livestock-sales.ts:663`

Each caller constructs the input from the persisted lot (`effectiveGradeForLot`,
moisture, DON, germination, bruise, value) rather than from tool arguments. Buyer
reputation and delivery-miss penalties are applied inside the same function after the
grade floor, so two outlets cannot apply standing twice or differently.

## Hall test

The same graded lot routed through elevator, direct and spot must produce the same
`gradeAdjustedMarketPriceCents`; only channel-specific premiums (florist, direct, IP) and
capacity gates may differ, and those are engine-owned. The elevator's own ticket builder
(`buildSettlementTicket`) prices line items from the same grade discount helper
(`gradeDiscountFromPriceCents`), which the docs describe as the live rate-based path.

## Observed outcome

No outlet accepts a caller price that would break parity. A forged lot value is capped in
all of them by the same `min`.
