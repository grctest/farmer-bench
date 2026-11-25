# Stage 6 — Cash balance

Margin debits, P&L credits and liquidation must post equal and opposite cash so NAV stays balanced. Current source passes this stage: the settlement helper balances every regime, margin is counted at par in NAV, and the committed artifact confirms `ledgerBalanced:true`.

## What works

- `futuresSettlementEntries(marginCents, pnlCents)` (`src/farmbench/engine/market-system.ts:780-822`) returns `cash` debit for `max(0, margin+P&L)`, `margin` credit, and either `marketing` debit for losses (with any excess beyond margin as an `accounts_payable` credit, `:800-813`) or `other_income` credit for gains (`:814-820`). Postings are balanced by `postLedgerEntry`. [[lat.md/finance#Ledger]]
- `buy_futures` debits margin/credits cash (`src/farmbench/tools/registry/markets.ts:773-789`), `close_position` posts realized P&L and removes the position (`:852-877`), and liquidation/expiry resync `cashCents` from the ledger (`market-system.ts:856-862,1096-1102`).
- NAV counts margin at par: `futuresMarginAssetCents` (`market-system.ts:911-913`) feeds `scoring.ts:408,436,473,494,515`, so an open hedge no longer depresses NAV by the deposit (v1 F-03 fixed).
- `docs/reference/scripted-year-baseline.json:95-124` records `futures_options_settlement` with `ledgerBalanced:true` and a positive `cash` value flow of 3,572¢ across `buy_futures`/`close_position`. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- Futures post only `cash`, `margin`, `marketing`, `other_income` and `accounts_payable`; they never touch buyer standing or receivables. An agent expecting a margined hedge to build reputation has no mechanic — this should be documented explicitly rather than discovered by trial.
- The committed scenario exercises a single long position with a 200-day delivery and a voluntary close; it does not exercise a *loss beyond posted margin* or a forced liquidation, so the `accounts_payable` branch has no published fixed-seed evidence.

## How to fix

Document the standing/receivable scope in [[lat.md/events-markets#Contracts and futures]] and the tool descriptions; add a `futures_margin_call` mechanic scenario driving an adverse price to liquidation (and one with loss > margin) and publish its balanced ledger assertion. [[lat.md/validity#Publication gates]]

## Evidence

- `src/farmbench/engine/market-system.ts:780-822,856-862,1096-1102,911-913`; `src/farmbench/tools/registry/markets.ts:773-789,852-877`; `src/farmbench/engine/scoring.ts:408,436,473,494,515`.
- `docs/reference/scripted-year-baseline.json:95-124`; `src/farmbench/runner/scripted.ts:1038-1055`.
- Probe unavailable; balance verified from source plus committed artifact.
