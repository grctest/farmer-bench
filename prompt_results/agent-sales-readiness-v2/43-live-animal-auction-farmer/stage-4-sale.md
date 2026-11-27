# Stage 4: Sale

Does `auctionSale` resolve a winner and apply commission, shrink and yardage to cash?

## Design intent

lat.md/livestock: shrink, yardage and commission reduce posted proceeds.

## Source-verified evidence

- `auctionSale` (`livestock-processing.ts:472-564`) sorts sealed bids, checks the reserve, then calls the shared `cullSettlementCents` (`:384-440`, invoked at `:542-549`) to compute fee, spread and net.
- Live caller `registry-livestock-depth.ts:375-383` passes `feeSchedule.commissionBps` (from `auctionFeeSchedule`, `:351-358`), `yardageCentsPerHead` and `AUCTION_SHRINK_PCT = 2.5` (`:69`).
- On a win, the tool removes head, appends a sale movement and posts `cash` debit / `livestock_sales` credit for `result.netCents` (`registry-livestock-depth.ts:391-418`).
- Caveat: `auctionSale` defaults `commissionBps` to a literal 200 (`livestock-processing.ts:482`) rather than `AUCTION_BASE_COMMISSION_BPS` (`:39`); the live caller supplies the constant-derived value, so the literal is only a drift hazard.

## Verdict

WORKS — deductions are real and cash is posted; a hardcoded default could drift.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
