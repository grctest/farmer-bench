# Stage 5: Constants

Are `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_RESERVE_FRACTION` actually consumed by the sale path?

## Design intent

lat.md/events-markets#Events: published commission and reserve fraction bound an auction.

## Source-verified evidence

- `AUCTION_BASE_COMMISSION_BPS = 200` and `AUCTION_YARDAGE_CENTS_PER_HEAD = 150` (`livestock-processing.ts:39,42`) are consumed by `auctionFeeSchedule` (`:335-355`), called at `registry-livestock-depth.ts:351`.
- `AUCTION_RESERVE_FRACTION = 0.85` is defined at `registry-livestock-depth.ts:70` (module-private, **not** in the cited file's public exports) and used at `:372-374` to derive `reserveCentsPerHead` from `baseCentsPerHead`.
- Caller `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct`, `bidSpreadFraction` are reported ignored (`:359-365`).

## Verdict

WORKS — both constants drive realized cash; the reserve constant's definition site is a private tool module.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
