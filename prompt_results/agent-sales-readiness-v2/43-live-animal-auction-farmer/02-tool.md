# Stage 2 — Tool

Question: is `manageLivestockDepth` action=auction exposed and routed by the dispatcher?

## What works

- **source-verified** The auction action is handled in `src/farmbench/tools/livestock/registry-livestock-depth.ts:269-520` under the `manage_livestock` tool (depth actions), which is part of the livestock tool grid consumed by the dispatcher.
- **source-verified** It validates head (positive integer, <= herd head), runs `livestockSaleGate` with `allowImmatureLiveSale: true` and returns coded refusals with enabling tools and withdrawal causes (`:275-320`).
- **source-verified** It reads transport condition/hours, welfare, standing-derived bid spread, fee schedule and seeded draws from state (`:340-420`).
- **source-verified** On success it removes head and book value, appends a sale movement and posts the auction ledger entry (`:433-500`).

## What is missing for an agent

- **source-verified** The action is one of many under `manage_livestock`, so the tool description must be read carefully; there is no dedicated `auction_livestock` tool with its own schema.
- **source-verified** The result does not include an enabling tool on `AUCTION_UNSOLD` (stage 6).

Fix: expose a dedicated auction action schema or document the depth action in the guide.
