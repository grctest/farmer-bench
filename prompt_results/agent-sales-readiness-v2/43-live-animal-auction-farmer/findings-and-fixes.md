# Findings and fixes — the live animal auction farmer (re-run)

Severity is relative to the auction-deductions/unsold-loss lens. Evidence labels: **source-verified**, **runtime-probed** (seed-1 `farmbench play`), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). The EIO block is resolved; the sold-auction "no deductions" suspicion is disproved by a runtime probe.

## Ranked findings (5 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | HIGH | Reserve-failed auction records no loss — state and ledger unchanged | source-verified: `registry-livestock-depth.ts:384-390`; `livestock-processing.ts:523-541` |
| F-02 | MEDIUM | No committed seed-1 scenario drives the sealed-bid auction tool | committed-artifact: `scripted.ts:1216-1226` uses `cull_livestock` |
| F-03 | LOW | `auctionBidsFromPrice` not used by the live tool | source-verified: `quotes.ts:533` vs `registry-livestock-depth.ts:366` |
| F-04 | LOW | `auctionSale` default commission is a literal 200 bps | source-verified: `livestock-processing.ts:482` vs `:39` |
| F-05 | LOW | Reserve/fee terms absent from pre-sale observation | source-verified: `observe-views.ts:797-822`; `registry-livestock-depth.ts:70` |

## Detailed fixes

### F-01 (HIGH) — Unsold auction has no loss
`auctionSale` returns zeros + `RESERVE_NOT_MET` (`livestock-processing.ts:523-541`) and the tool returns the original `state` with `AUCTION_UNSOLD` (`registry-livestock-depth.ts:384-390`). **Fix:** in `!result.sold`, post a balanced `losses`/`cash` entry for yardage/handling, call `adjustReputation`, persist `auction_unsold:<herdId>:<day>` and a movement, and return the mutated state with `lossCents`.

### F-02 (MEDIUM) — No reference-year auction evidence
**Fix:** add `livestock_sealed_auction` with reserve-met and reserve-failed runs; assert cash/fee/herd (and loss) deltas.

### F-03 (LOW) — Bid helper split
**Fix:** make `auctionBidsForState` delegate to `auctionBidsFromPrice`, or rename the advisory quote helper.

### F-04 (LOW) — Commission default drift
**Fix:** default `auctionSale` commission to `AUCTION_BASE_COMMISSION_BPS` instead of the literal `200`.

### F-05 (LOW) — No pre-sale reserve/fee read
**Fix:** add a `livestockAuctionTerms` observation slice with `enablingTool`.

## Resolved / disproved

- **Prior F-03 ("probe blocked by EIO") — RESOLVED, runtime-probed:** seed-1 play works; reserve-met auction produced `netCents:337` with `commissionCents:10`, `yardageCents:150`, `shrinkCents:13`, and `ignoredArgs` for forged reserve/commission/shrink.
- **"Auction settles a flat price with no deductions" suspicion — DISPROVED, runtime-probed** as above.
- **"AUCTION_RESERVE_FRACTION unwired" — RESOLVED, source-verified:** `registry-livestock-depth.ts:70,372-374`.

Back to [README](README.md)
