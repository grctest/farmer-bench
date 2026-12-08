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

## Enhancement pass

Re-verified from current source (runtime not re-probed):

- FMN-01: `market-system.ts:1242-1245` (year mismatch or `day >= deadline`),
  `:1257` (`clock.day + FUTURES_MARGIN_CURE_DAYS`), notice message at `:1271`.
- FMN-02: `depositFuturesMargin` `market-system.ts:1126-1216` has no request
  key; tool `tools/registry/markets.ts:1276-1299` accepts only position/amount.
- FMN-03: `futuresMarginAssetCents` `market-system.ts:1349-1351`;
  option margin posted/released on the `margin` account at
  `financial-lifecycle.ts:112-131`, `:175-183`; NAV bucket
  `scoring.ts:611,643,695,717`.
- NEW-01: `marginCallDeadlineDay`/`marginCallYearIndex` are read at
  `market-system.ts:1242-1258` and cleared only at `:1189-1194`; a
  `grep` over the whole tree found no other clearing site.
- NEW-02: ornamental expiry branch `market-system.ts:1776-1799` posts no
  ledger entries, while `:1840-1848` filters the position out; no invariant
  reconciles the `margin` account (`invariants-advanced-systems.ts:577-610`).

Could not verify: runtime liquidation timing, whether a call ever lands in the
last three days on seed 42, and whether any legacy ornamental futures position
exists in a real save (NEW-02). These remain source-level claims only.

Queries/reads used: `grep` for
`marginCallDeadlineDay|marginCallYearIndex`,
`export function (futuresMaintenanceFloorCents|...)`, plus direct reads of
`market-system.ts:1040-1369,1700-1859`, `scoring.ts:595-734`,
`financial-lifecycle.ts:100-199`, `invariants-advanced-systems.ts:560-639`,
`tools/registry/markets.ts:1260-1319`. No bash, no test/harness/lat CLI run.

Evidence-class summary for the enhancement pass: source-verified - all
re-verifications, NEW-01 and NEW-02 (NEW-02 legacy-path reachability not
runtime-demonstrated); committed-artifact - none; runtime-probed - none;
historical - the original prompt's resolved notes (unchanged).
