# Stage 5: Solvency and NAV

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Insolvency readout and the Night liquidation notice | `src/farmbench/tools/registry/observe.ts`; `market-system.ts:1429-1439` |
| Reachable | Unmet call after the cure window | `market-system.ts:1371-1407` |
| Executed | Forced liquidation posts `futuresSettlementEntries` and removes the position | `market-system.ts:1408-1441` |
| Effective | Margin asset counted once in NAV via `futuresMarginAssetCents` | `src/farmbench/engine/scoring.ts:817`, `:853`, `:905`, `:964-987` |
| Observable | `MARGIN_CALL` and `MARGIN_LIQUIDATION` notices; observation row | `market-system.ts:1392-1404`, `:1429-1439`; `observe-views.ts:1383-1412` |
| Settled | Loss beyond margin credits `accounts_payable`; cash only when `margin + pnl > 0` | `market-system.ts:1187-1229` |
| Repeatable | Position removed; re-run cannot liquidate twice | `market-system.ts:1423-1428` |

## Trace and notes

- **F-03 (Medium):** the observation row names `enablingTool: 'buy_futures'` (`observe-views.ts:1411`) when a call is live; the correct cure is `deposit_futures_margin` (`FUTURES_MARGIN_ENABLING_TOOL`, `market-system.ts:1251`).
- The liquidation settlement is balanced and cannot mint cash: a loss beyond margin becomes a payable (`market-system.ts:1207-1220`), and NAV reads the margin account once.
- Distress from an unpaid call reaches credit through `accounts_payable` and the bankruptcy gate, not through cash creation.
- The year-boundary deadline defect (F-01) is what makes a late-season liquidation reachable earlier than advertised.

Findings: F-03.
