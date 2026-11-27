# Stage 5 — Constants

The prompt suspects `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_RESERVE_FRACTION` are advisory. The commission rate is genuinely consumed; the reserve fraction is consumed but produces a threshold that can never bind.

## What works

- `AUCTION_BASE_COMMISSION_BPS = 200` (`src/farmbench/engine/livestock-processing.ts:28`) is read by `auctionFeeSchedule` at `:180`, adjusted for repeat sellers/premium channel (`:181-186`), passed at `src/farmbench/tools/livestock/registry-livestock-depth.ts:382` and consumed by `auctionSale` when computing `netCents`. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- `AUCTION_RESERVE_FRACTION = 0.85` is defined at `registry-livestock-depth.ts:63` and applied at `:370-372` (`reserve = round(base × 0.85)`), then passed to `auctionSale` at `:381`.
- `AUCTION_BID_SPREAD_FRACTION = 0.16` (`livestock-processing.ts:25`) bounds the ladder; `auctionFeeSchedule` uses `AUCTION_YARDAGE_CENTS_PER_HEAD` for per-head handling.

## What is broken or missing for an AI agent

- Reserve is unreachable (stage 6): with spread ≤0.16 the lowest bid is `0.92×base`, above `0.85×base`.
- `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead` and `shrinkPct` are all listed as ignored caller args (`registry-livestock-depth.ts:340-346`, `365-369`), so the agent cannot lower the reserve to test the failure path.
- The constants and fee schedule are not published in observation or an auction quote tool (stage 1), so the agent cannot verify them without reading source.

## How to fix

- Accept a bounded caller reserve (`0 ≤ reserve ≤ base`) or add a low-ball bid lane whose floor is below `0.85×base`, rejecting out-of-band reserves with `VALIDATION_ERROR`.
- Expose `AUCTION_BASE_COMMISSION_BPS`, yardage and reserve in an `auction_quote` read tool.

## Evidence

- `src/farmbench/engine/livestock-processing.ts:25,28,172-192,309,631-648`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:62-63,332-339,340-346,365-386`. [[lat.md/livestock#Dairy and processing]]
- Probe availability: `--seed 1` blocked by EIO; constant consumption is source-verified.
