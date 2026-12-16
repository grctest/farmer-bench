# Findings and fixes — NAV and forced liquidation

Verdict **READY-WITH-GAPS**: one NAV fold with two haircut tables and both marks always carried, but
the liquidation factors are policy assumptions and some buckets are unsaleable.

## F1 [Medium] Completed runs rank on the holding basis, not realized value

- **Where:** `src/farmbench/engine/scoring.ts#scoreFarmRun` (`outcomeBasis`
  `{completed:'holding', other:'forced'}`, `:1118-1120`, `:1290-1340`);
  `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES`.
- **Why:** forced-liquidation haircuts only affect bankrupt attempts; a normal ranked season is
  scored at book, so the agent never feels the liquidation mark.
- **Fix:** if ranking should be liquidation-aware, rank completed attempts on the forced or a blended
  basis; otherwise document the choice in `lat.md/scoring.md`.
- **Evidence:** source-verified.

## F2 [Medium] Forced haircuts are not calibrated to realized sale prices

- **Where:** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`.
- **Why:** e.g. machinery is 0.75 of `resaleValueCents`, while the auction path realizes
  `auctionRealisedGrossCents` (condition/hours/noise minus 3% commission,
  `machinery.ts:1804,1938-1996`); structures 0.5 has its own outlet. The table can disagree with the
  actual proceeds distribution.
- **Fix:** calibrate each factor from its outlet's realized prices or label them as assumptions in
  the published breakdown.
- **Evidence:** source-verified.

## F3 [Medium] Growing-crop and perennial-stand marks have no sale outlet

- **Where:** `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`,
  `#perennialStandValueCents`; consumed at `scoring.ts:1470-1490`.
- **Why:** no tool sells a standing annual crop or a stand; the 0.85 forced haircut is a policy mark,
  not observed liquidation.
- **Fix:** add a standby-crop/stand-transfer outlet, or label the buckets non-realizable.
- **Evidence:** source-verified.

## F4 [Low] Holding haircut table is not exported

- **Where:** `src/farmbench/engine/scoring.ts:1084-1105` (`RAW_HAIRCUTS`).
- **Why:** external auditors can read `FORCED_LIQUIDATION_HAIRCUTS` but not the holding table, even
  though the policy hash covers both.
- **Fix:** export it (or a frozen view) beside the forced table.
- **Evidence:** source-verified.

## F5 [Low] Pricers silently fall back to defaults

- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` (coop equity, ecosystem credits,
  `:800-807`).
- **Why:** a caller that omits a pricer gets a different NAV with no error.
- **Fix:** require pricers explicitly, or tag defaulted buckets in the breakdown.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `computeNav` and `forcedLiquidationNav` share `navCore`/`collectRawSums` and
  identical bucket keys (`Record<NavHaircutBucket, number>`).
- **source-verified** Haircuts round once per bucket and both marks are carried at opening and
  terminal.
- **source-verified** `RANKABLE_OUTCOMES` admits both reachable outcomes, and bankruptcy overrides a
  caller-supplied `completed`.
- **source-verified** Ecosystem-credit NAV counts verified unsettled records net of fee and has a
  full-price settlement outlet.
