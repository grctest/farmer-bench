# Verification — futures margin → night call → solvency

## Frame

Seed **7**, ruleset `standard`, one open futures position with posted margin, horizon 365 days. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/finance.md`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — used only to frame probe candidates |

## Source symbols read

`market-system.ts` (`futuresSettlementEntries`, `futuresMaintenanceFloorCents`, `enforceFuturesMaintenance`, `futuresMarginAssetCents`, `markFuturesToMarket`, `settleExpiredFutures`, Night sequence `:326-331`), `scoring.ts:42,591,675,697`, `tools/registry/markets.ts:869`, `tools/registry/advanced-systems.ts:1151,1225-1250`, `tools/registry/quotes.ts:150,615`, `engine/financial-lifecycle.ts#postOptionMarginCalls`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Position authority | state/catalog mark and entry | **resolved** |
| Night mark | once per position, balanced entries | **resolved** |
| Floor | standing-aware, live | **resolved** |
| Top-up | no public tool; immediate liquidation | **open FMN-01** |
| Solvency/NAV | one count, payable; no credit effect | **open FMN-02**, FMN-03 doc-only |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/market-system.ts#depositFuturesMargin/#FUTURES_MARGIN_ENABLING_TOOL/#FUTURES_MARGIN_CURE_DAYS/#futuresMaintenanceFloorCents/#settleExpiredFutures`, `tools/registry/markets.ts:1145`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 2 still open (CLN-01, SM-03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
