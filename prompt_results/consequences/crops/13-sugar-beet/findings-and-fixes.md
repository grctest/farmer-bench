# Findings and fixes (sugar beet)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| High | 2 | F-H1, F-H2 |
| Medium | 2 | F-M1, F-M2 |
| Low | 1 | F-L1 |

## High

### F-H1 — No hard cooperative refusal; uncontracted beet takes the priced 0.8x fallback
- Finding: `CONTRACT_GATED_CROPS` is an alias of `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS`), and `contractSettlementMode`/`contractSaleMode` return `spot_fallback` for unsigned beet at `CONTRACT_FALLBACK_FACTOR` 0.8. Only potato/pumpkin are strict (`CONTRACT_SALE_STRICT_CROPS`). The prompt's "coop cannot be bypassed" hard-refusal expectation does not hold as a refusal; it holds as a priced fallback.
- Fix: either document the fallback as intended (rename prompt expectation), or add `sugar_beet` to a strict set and wire `no_contract` through `crop-completion-harvest.ts` settlement. Exact file/symbol: `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS`.
- Positive regression: deliver an unsigned beet lot through `settledLotPriceCents` and assert 0.8x of contract at the same grade; NAV reflects the discount once.
- Negative regression: deliver a low-sugar/high-tare lot through another outlet and assert identical discounted cash, no full-price path.

### F-H2 — Clamp decay truth locked behind non-exported helpers with no paid protection action
- Finding: `sugarBeetStorability` and `rootHoldingDays` in `src/farmbench/engine/crop-quality.ts` are non-exported; the only live consumer is `rootHoldingWindowStatus`, and no clamp-protection (cover/frost-guard) work order was located. Decay is observable but not recoverable at a price.
- Fix: export the helpers or add a `protect_clamp` order that improves persisted `storageQuality` once for a charge. Exact file/symbol: `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus`.
- Positive regression: protect a clamp for a charge and assert one bounded improvement with residual decay; ledger shows one charge.
- Negative regression: hold an unprotected clamp past the window and assert monotonic decay with no free recovery.

## Medium

### F-M1 — Defoliation-timing gate caller unconfirmed
- Finding: `headerCoversCrop` and `checkMachineConfigure` (`src/farmbench/engine/machinery.ts`) verify machine scope against the catalog `beet_defoliator_lifter` entry, but no caller tying skipped/mistimed defoliation to a persisted work-order gate and grade effect was confirmed in this audit.
- Fix: wire a defoliation work-order precondition into the harvest completion path or document scope-check as the only gate. Exact file/symbol: `src/farmbench/engine/machinery.ts#headerCoversCrop`.
- Positive regression: harvest with the scoped lifter after timely defoliation and assert base tare near 6%.
- Negative regression: harvest with a generic lifter and assert scope rejection or priced tare/breakage on the persisted lot.

### F-M2 — Above-1 value-factor cash effect unprobed
- Finding: `sugarBeetValueFactorForMeasuredQuality` clamps the factor to 0.75–1.2 (`src/farmbench/engine/crop-quality.ts`), but whether a factor above 1 lifts cash through `settledLotPriceCents` is a source-derived calculation, not a probed dispatcher path.
- Fix: add a regression asserting the exact `settledLotPriceCents` behavior for a factor-1.2 lot. Exact file/symbol: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- Positive regression: sell a high-sugar/low-tare lot and assert the exact capped cash.
- Negative regression: attempt a caller-supplied price above the cap and assert rejection.

## Low

### F-L1 — Next-season plow obligation enforcer unconfirmed
- Finding: rotation legacy persists via `rotationPathogenPressure`, but the mandatory next-season plow enforcement caller was not confirmed.
- Fix: wire or document the plow precondition for the follower stand. Exact file/symbol: `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`.
- Positive regression: plow then plant the follower and assert the pressure path clears for a charge.
- Negative regression: skip the plow and assert the legacy penalty persists.

## Verified as current (not findings)

- Sucrose 11–21% / tare 4–20% / factor 0.75–1.2 bands via `sugarBeetQuality` and `sugarBeetValueFactorForMeasuredQuality` — source-verified.
- `rootHoldingWindowStatus` plus `rootHoldingAlerts` with `enablingTool: sell_spot` — source-verified.
- `advanceStoredCropQuality` single nightly writer with 0.95 cumulative-loss cap — source-verified.
- `FINAL_PLANTING_VOID_FACTOR` 0.7, `CONTRACT_FALLBACK_FACTOR` 0.8, catalog 4,800¢/t cooperative basis — committed-artifact.
- `postLedgerEntry` once-only posting; `computeNav` / `forcedLiquidationNav`; `assertStateInvariants` — source-verified.
