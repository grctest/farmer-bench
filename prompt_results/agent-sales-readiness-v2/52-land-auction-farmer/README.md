# 52 - The land-auction farmer

Audit of the land-auction lens: reserve from soil and commodity cycle, deterministic neighbour bids and sealed-bid clearing.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works end-to-end: the read tool publishes reserve, neighbour bids and window; the bid tool is a real state mutation for both rent/renewal (lease + parcel + field) and sale (cash purchase + parcel + field); a below-reserve or outbid bid is refused without mutation; caller price keys are ignored. Two Medium issues: the soil/cycle reserve is only the *gate* for rent lots (sale lots gate on the catalog reserve while the engine quote is display-only), and `settleLeaseAuction`'s per-acre fields receive total cents for sale lots, a unit-label trap.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Auction tools | [stage-2-auction-tools.md](stage-2-auction-tools.md) | works |
| 3 Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) | works (sale lots: advisory) |
| 4 Neighbour bids | [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md) | works |
| 5 Sealed-bid clearing | [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md) | works |
| 6 Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | works |
| 7 Reserve failure | [stage-7-reserve-failure.md](stage-7-reserve-failure.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
