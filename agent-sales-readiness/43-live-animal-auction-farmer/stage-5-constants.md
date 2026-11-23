# Stage 5 — Constants

Both named constants are live, but they do opposite jobs. `AUCTION_BASE_COMMISSION_BPS` reduces realized cash through `auctionFeeSchedule` and the auction settlement. `AUCTION_RESERVE_FRACTION` is consumed too — yet its value (0.85) sits below the lowest possible bid (0.92×base), so a reserve failure can never occur. The "advisory-only constant" suspicion is therefore half wrong: commission is real; reserve is real but self-defeating.

## What works

- `AUCTION_BASE_COMMISSION_BPS = 200` is defined at `src/farmbench/engine/livestock-processing.ts#AUCTION_BASE_COMMISSION_BPS:19` and consumed by `auctionFeeSchedule` (`livestock-processing.ts:76-96`, base assigned at `:84`, loyalty −25 bps at `:85-86`, premium +50 bps at `:87`). The live tool calls that schedule at `src/farmbench/tools/livestock/registry-livestock-depth.ts:301-308`, passes `feeSchedule.commissionBps` into `auctionSale` at `:337`, and the engine computes `commissionCents = round(gross × bps / 10000)` (`livestock-processing.ts:189`) and subtracts it from `netCents` (`:192-194`). The seed-1 probe produced `commissionCents:11` on a 526¢ gross, i.e. 200 bps. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- `AUCTION_BID_SPREAD_FRACTION = 0.16` (`livestock-processing.ts:16`) is the default spread in `auctionBidsFromPrice` (`:392`) and the clamp ceiling in the tool (`registry-livestock-depth.ts:321-324`). `AUCTION_YARDAGE_CENTS_PER_HEAD = 150` (`:22`) flows through `auctionFeeSchedule` (`:90`) to `auctionSale` and cash (probe: 150¢ deducted on one head).
- `AUCTION_RESERVE_FRACTION = 0.85` is defined locally at `src/farmbench/tools/livestock/registry-livestock-depth.ts:52` (the prompt's named site) and consumed at `:325-327`: `reserveCentsPerHead = Math.round(baseCentsPerHead * 0.85)`. It is not dead code. Caller `reserveCentsPerHead` is rejected, so this constant is authoritative.

## What is broken or missing for an AI agent

- **Reserve is mathematically unreachable (F-01).** With `spreadFraction ≤ 0.16` and draws in `[0,1]`, `auctionBidsFromPrice` yields bids in `[0.92×base, 1.08×base]` (`livestock-processing.ts:392-405`). The reserve is `0.85×base` (`registry-livestock-depth.ts:325-327`). The `RESERVE_NOT_MET` condition `winning.priceCentsPerHead < reserveCentsPerHead` (`livestock-processing.ts:172-187`) is therefore always false; equal-or-above still sells because the comparison is strict. `NO_BIDS` (`:154-166`) is also impossible: the default bidder array always has three entries and the tool never passes an empty array (`:330-335`). The `AUCTION_UNSOLD` branch at `registry-livestock-depth.ts:342-348` is dead in production.
- **Caller override is impossible (F-03).** `reserveCentsPerHead` is listed in the ignored set (`registry-livestock-depth.ts:309-315`, echoed at `:407-409`). **Probe:** passing `reserveCentsPerHead: 1_000_000_000` still returned `code:'OK', sold:true`, cash +307¢, herd 60→59. The persona's stated behaviour — "sets a reserve" — is not supported; the agent can only accept the engine's 0.85 fraction.
- **No calibration evidence for 0.85/0.16/2.5/150.** No calibration band enumerates these auction constants; [[lat.md/validity#Calibration and performance]] lists bands for other domains, and [[lat.md/validity-evidence#Baselines]] has no auction scenario. The values are provisional but published as if settled.

## How to fix

1. Make reserve reachable: derive it from an agent-supplied reserve that is validated against the book value (e.g. accept `reserveCentsPerHead` within `[0, base]` and reject anything above `base` with `VALIDATION_ERROR`), or widen the spread ceiling so a `poor`-transport/low-draw path can produce a bid below `0.85×base`. Keep the caller-out-of-range rejection rule documented in [[lat.md/validity#Exploits, metamorphic, and counterfactual]].
2. If the engine must own the reserve, expose an explicit `reserveFraction` read/quote (Stage 1) and add a `forceBelowReserve` test hook or catalogue scenario so reserve failure is reachable in a seeded run.
3. Add a calibration band covering `AUCTION_RESERVE_FRACTION`, `AUCTION_BID_SPREAD_FRACTION`, `AUCTION_SHRINK_PCT` and the fee schedule, and commit a fixed-seed assertion that at least one below-reserve auction occurs in a season.

## Evidence

Source-verified: `src/farmbench/engine/livestock-processing.ts:16,19,22,76-96,154-187,189-194,392-405`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:51-52,301-341,407-409`; `tests/unit/engine/livestock-market-depth.test.ts:23-32`. Seed-1 probe (real): forced `reserveCentsPerHead:1000000000` → `{"code":"OK","sold":true,"netCents":307,"ignoredArgs":["bidSpreadFraction","reserveCentsPerHead","commissionBps","yardageCentsPerHead","shrinkPct"]}`, cash 10,000,000→10,000,307, herd 60→59.
