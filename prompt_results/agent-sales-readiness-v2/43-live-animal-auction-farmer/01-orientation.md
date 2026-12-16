# Stage 1 — Orientation

Question: do observation and livestock reads expose the auction action, bid bands and reserve
guidance?

## What works

- **source-verified** The livestock guide and herd readouts expose species, head, weight, welfare band, withdrawal and sale gate state (`lat.md/livestock.md:29`).
- **source-verified** `manage_livestock action=auction` returns the fee schedule, applied fees, welfare score/multiplier, transport score, genetics adjustments and (for sheep) the carcass grade/multiplier after the sale (`registry-livestock-depth.ts:470-520`).
- **source-verified** The general quote tool publishes a livestock bid ladder with `auctionBidsFromPrice` and the fee schedule (`quotes.ts:585-600`), and `enablingTool: cull_livestock`.

## What is missing for an agent

- **source-verified** The bid bands and reserve are not shown before an auction: the reserve is a fixed 85% of the welfare-adjusted base and the bids are seeded, so the agent cannot see whether the lot is likely to meet reserve.
- **source-verified** The auction's sale gates (standstill/quarantine/withdrawal) are only reported as a refusal, not in the pre-sale readout.

Fix: publish expected bid range and reserve per head on the herd readout before the auction.
