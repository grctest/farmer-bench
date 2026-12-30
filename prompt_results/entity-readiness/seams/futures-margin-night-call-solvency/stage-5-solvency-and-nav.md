# Stage 5 — Solvency and NAV

Scope: `futuresMarginAssetCents` is counted once in `computeNav`, and an unmet
call reaches payables and credit without minting cash.

## Result — Partially functional (`source-verified`)

## End-to-end trace

| Element | Evidence |
|---|---|
| Public tool | `get_nav_breakdown` / `get_insolvency_status` (read-only); the enforceable path is the Night pass |
| Handler | `enforceFuturesMaintenance` liquidation branch (`src/farmbench/engine/market-system.ts:1478-1515`) calls `futuresSettlementEntries(position.marginCents, unrealized)` |
| Mutation | balanced entry set: `cash` debit `max(0, margin + pnl)`, `margin` credit `margin`, `marketing` debit `-pnl` on loss, `other_income` credit `pnl` on gain, `accounts_payable` credit `max(0, -pnl - margin)` for the uncovered loss; posting once-key `FUTURES-LIQUIDATION:<id>` |
| Night caller | `createMarketSystem` (`market-system.ts:576`) |
| NAV | `collectRawSums` (`src/farmbench/engine/scoring.ts:922-924`) sets `margin = futuresMarginAssetCents(state) + openPositionMarkToMarketCents(state, state.clock)`; `assembleNav` applies `margin` at par in both holding and forced bases (`FORCED_LIQUIDATION_HAIRCUTS.margin = 1`); `computeNav` (`scoring.ts:1141`) folds it once |
| Obligations | `outstandingObligationsCents` (`scoring.ts:1676`) includes `accountBalanceCents(ledger, 'accounts_payable')`; `covenantInputs` current liabilities include `accounts_payable` (`lender.ts:1141`) |
| Invariants | `assertStateInvariants` → `assertFuturesPositions` (`src/farmbench/engine/state/invariants.ts:2070`) validates margin, mark, and deadline fields (deadline bounded to 365 + 3) |
| Symbols | `futuresMarginAssetCents`, `openPositionMarkToMarketCents`, `futuresSettlementEntries`, `computeNav`, `outstandingObligationsCents` |
| Evidence class | `source-verified` |

## Gate check

| Gate | Result |
|---|---|
| Settled and durable | Pass (source) — balanced posting and removal of the position; once key prevents replay |
| NAV counts margin once | Pass — `futuresMarginAssetCents` appears only in the `margin` bucket (never in receivables or environmental quality) |
| No cash minting | Pass — `cashBack = max(0, margin + pnl)`; uncovered loss credits `accounts_payable` |
| Payable reaches NAV and credit | Pass — `accounts_payable` is an obligations/deductible liability and a current liability for covenants |
| Payable discoverability | Partial — `FMN-10`: no payable-wall row for the futures margin-call deadline or the `accounts_payable` balance, and no dedicated repayment tool |
| Credit treatment of open margin | **Fail** — `FMN-09`: `covenantInputs` omits the `margin` ledger asset from current assets, so posting margin reduces working capital and can trigger a covenant breach |

## Defects observed

- **FMN-09 (Medium):** `covenantInputs` (`lender.ts:1133-1145`) sums cash,
  receivables, inventory and prepaids as current assets but omits the `margin`
  ledger account, even though margin is cash collateral owned by the farmer.
- **FMN-10 (Low):** `upcomingNamedDeadlines` (`tools/registry/finance.ts:267-305`)
  lists `futures_expiry:<id>` only; no margin-call deadline row, and
  `upcomingObligationItems` does not surface the `accounts_payable` balance.
- **FMN-06 (Medium):** `SALES_SLICE_FLOOR` omits `marketPositions`, so the
  bounded sales observation can drop the whole position/margin-risk slice
  (`observe-views-slices.ts:119-185`).
