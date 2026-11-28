# Stage 3 — Depreciation

`AUCTION_AGE_DEPRECIATION_PER_YEAR` reduces realized hammer at settlement; the stale "display-only depreciation" suspicion is resolved.

**Verified `[SV]`.** The constant is `engine/machinery.ts:1441` (0.04/year). `auctionRealisedGrossCents` computes `ageFactor = max(AUCTION_MIN_AGE_FACTOR 0.4, 1 - ageYears * 0.04)` at `:1594-1597` and multiplies it into gross at `:1611`. `settle_machine_auction` uses that helper at `tools/registry/machinery-auction.ts:186`, so age changes cash, not just an estimate. The resale path separately applies aging through `appraisalResaleCents` (`engine/transaction-friction.ts:127-142`).

**Runtime `[RP]`.** Seed-1 auction hammer for `planter_8row` (null hours → age 0) was 980,900c; the age factor for high-hour machines is exercised by the hours-based proxy in the same helper.

**Fix.** None.
