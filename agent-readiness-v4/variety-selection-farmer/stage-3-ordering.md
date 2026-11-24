# Stage 3 — Ordering (v4)

**Works.** `order_input` rewrites product ids to variety SKUs, charges deposits, mints certified seed lots and rolls seeded supplier shocks; `relicense_seed` is exposed.

**Still broken.** V-07: `INPUT_STOCK_CAPS.seed = 20_000_000` (`engine/input-market.ts:239`) is checked at `:544` after the cash check at `:695`, so `INSUFFICIENT_FUNDS` fires first and the cap is non-binding. V-06 refuge: a shortfall still produces only `SEED_REFUGE_SHORTFALL` with "planting-side block applies at planting" (`input-market.ts:786-816`) — no actual block. **Fix:** reorder cap/cash checks and persist refuge attestations for a planting gate. Source-verified, runtime not re-probed.
