# Verification - futures margin/Night call/solvency

## Fixed setup

- Seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed**.

## Verified in source

- `market-system.ts#futuresSettlementEntries` (:1060),
  `#futuresMaintenanceFloorCents` (:1110), `#depositFuturesMargin` (:1126),
  `#futuresMarginAssetCents` (:1349), `#enforceFuturesMaintenance` (:1219),
  `#markFuturesToMarket` (:1725), `#settleExpiredFutures` (:1763), Night order
  at `:436-445`.
- `markets.ts` `FuturesPosition` and constants `:101-149`;
  `futuresMarkPriceCents` `:664`.
- `scoring.ts#computeNav` margin bucket `:611,643,695,717` and forced haircut
  `:813,841`.
- `tools/registry/markets.ts` `buy_futures` (:1050) and
  `deposit_futures_margin` (:1270).
- `state/invariants-advanced-systems.ts:604` position-margin validation.

## Could not verify

- Actual nightly ordering and liquidation at runtime (no probe).
- Whether the margin-call deadline ever falls in the last three days on seed 42
  (the defect is structural, not demonstrated on that seed).
- SM-03 NAV-delta mismatch and CLN-01: no source evidence of a mismatch in
  these paths; not reproducible without a runtime probe.

## Queries used (rg patterns)

- `export function (futuresMaintenanceFloorCents|futuresSettlementEntries|futuresMarginAssetCents|depositFuturesMargin|settleExpiredFutures)`
- `enforceFuturesMaintenance|markFuturesPositions|settleExpiredFutures|marginToMarket`
  (then `markFuturesToMarket|markOptionsToMarket`)
- `markFuturesToMarket|markOptionsToMarket`
- `futuresMarginAssetCents|margin` in `scoring.ts`
- `name: '(file_crop_claim|...|buy_futures|deposit_futures_margin|...)'`
- `insurance|margin|collateral|futures` in `state/invariants.ts`

## Evidence-class summary

- source-verified: all stage facts and findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: the prompt's "resolved" notes (FMN-01 exposure, once-per-position
  mark, balanced entries with a payable leg, expiry removal) were treated as
  historical and re-checked; all four agree with current source.
