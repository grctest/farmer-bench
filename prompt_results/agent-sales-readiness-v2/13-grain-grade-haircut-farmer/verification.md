# Verification - grain-grade-haircut farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- Canonical table and identity alias (`src/farmbench/engine/grade-discounts.ts:21-83`),
  forwarded by `market-sale-paths.ts:368-377` and `elevator.ts:344-345`.
- `qualityAdjustedPriceCents` (`market-sale-paths.ts:398-407`) callers at
  `:562`, `marketing-contracts.ts:1256`, `markets.ts:200`;
  `gradeDiscountFromPriceCents` (`:385-394`) caller `logistics.ts:1876`.
- `settledLotPriceCents` applies the haircut inside the payable price
  (`market-sale-paths.ts:474-711`).
- `buildSettlementTicket` (`elevator.ts:929-1043`) and reconciliation
  (`elevator.ts:1203-1212`, `logistics.ts:2000-2010`).
- Caller grade/moisture/price attestations are ignored and echoed
  (`src/farmbench/runner/tool-validation.ts:69-91`).
- Drying regrades `high moisture` lots (`crop-quality.ts:2760-2778`,
  `drying.ts:856-866`) and can heat-damage them (`drying.ts:868-950`).
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- The realized cash delta of a graded sale at seed 1 over 365 days (needs the
  harness).
- Whether GG-3 produces an observable grade difference between outlets in a
  real season (the seam is source-verified, not run).

## Commands / queries used

- `grep -rn "settledLotPriceCents|qualityAdjustedPriceCents|gradeDiscountFromPriceCents|GRADE_DISCOUNTS|GRADE_MULTIPLIERS" src`
- `grep -rn "buildSettlementTicket|settlementCashReconciliation|effectiveGradeForLot" src`
- Direct reads of `market-sale-paths.ts`, `grade-discounts.ts`, `elevator.ts`,
  `logistics.ts`, `markets.ts`, `markets-tool-sell-spot.ts`,
  `markets-specialty.ts`, `drying.ts`, `crop-quality.ts`, `observe-views.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
