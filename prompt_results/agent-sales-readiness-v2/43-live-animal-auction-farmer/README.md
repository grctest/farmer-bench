# Live animal auction farmer — sales/valuation readiness audit

Entity: an auction-linked livestock farm that sells live animals through `manage_livestock action=auction` and must see sealed bids, reserve outcome, commission, shrink and yardage.

**Overall verdict: Partially functional.** The auction ladder and settlement are real and caller price/spread/fee arguments are ignored, but the agent cannot actually set a reserve (it is ignored) and a below-reserve auction records no loss at all.

**Economic result: Not verified.** No probe was authorized; 365-day proceeds are `not re-probed`. Source shows commission, shrink and yardage reduce net cash on a sold lot, but the unsold case has no economic consequence.

Fixed setup for anything stated: seed 42 (brief default; persona suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days.

**Enhancement pass:** 4 confirmed (F43-1, F43-2, F43-4, F43-5), 0 corrected, 1 invalidated (F43-3: `auctionBidsFromPrice` does have a live caller), 0 new. All claims re-derived from current source; runtime still not re-probed.

## Files

- [stage-1-2-orientation-and-tool.md](stage-1-2-orientation-and-tool.md)
- [stage-3-4-bids-and-sale.md](stage-3-4-bids-and-sale.md)
- [stage-5-6-constants-and-reserve-failure.md](stage-5-6-constants-and-reserve-failure.md)
- [stage-7-8-probe-and-evidence.md](stage-7-8-probe-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Stage verdicts

| Stage | Verdict | Core evidence |
|---|---|---|
| 1 Orientation | Partially functional | action routed via `manageLivestockDepth` (tools/livestock/registry-livestock-depth.ts:267); bid bands/reserve guidance not surfaced; `MANAGE_LIVESTOCK_ACTIONS` omits `auction` (F43-5) |
| 2 Tool | Fully functional | `manage_livestock` → depth at registry-livestock.ts:409; auction branch settles |
| 3 Bids | Fully functional | `auctionBidsForState` (engine/livestock-processing.ts:1191) called at registry-livestock-depth.ts:403 |
| 4 Sale | Fully functional | `auctionSale` (livestock-processing.ts:677) applies `cullSettlementCents` commission/shrink/yardage |
| 5 Constants | Fully functional | `AUCTION_BASE_COMMISSION_BPS` (livestock-processing.ts:47) via `auctionFeeSchedule`; `AUCTION_RESERVE_FRACTION` (registry-livestock-depth.ts:88) used at :410 |
| 6 Reserve failure | Partially functional | unsold returns `AUCTION_UNSOLD`, state unchanged, no loss (F43-2); caller reserve ignored (F43-1) |
| 7 Probe | Not run | no probe authorized |
| 8 Settlement/evidence | Partially verifiable | ledger posting source-verified on a sale; 365-day outcome not re-probed |
