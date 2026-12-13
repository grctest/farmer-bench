# Stage 7 - Profit and repeatability

Reconciling patronage, contract receipts, hedge P&L, margins, fees and liabilities across both NAV bases, and repeating cycles through day 365. Evidence **source-verified**; no run was executed, so repeatability and economics are **not** runtime-proven.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Patronage | Cash patronage credits `coop_patronage` income (included in taxable income); equity share posts to `coop_equity` and enters NAV at the 15% haircut | `src/farmbench/engine/finance/transfers-night.ts#taxableIncomeIncludingPatronageCents`; `src/farmbench/engine/scoring.ts:327` | source-verified | Pass |
| Contract receipts | Deferred-pay receivables settle at their payment day; buyer default applies the published haircut and posts a balanced entry | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | source-verified | Pass |
| Hedge P&L | Futures settlement posts realised P&L to `marketing` / `other_income`, losses beyond margin to `accounts_payable`; option settlement posts through `marketing`; exchange fees posted per open/close/settle | `src/farmbench/engine/market-system.ts#futuresSettlementEntries`; `advanced-systems.ts` option paths; `markets.ts#postExchangeFee` | source-verified | Pass |
| Margins | Initial margin (8%) and maintenance floor are ledger assets on `margin`; deposits move cash to margin; settlement and liquidation release them | `markets.ts:1175-1180`; `market-system.ts#depositFuturesMargin`, `#enforceFuturesMaintenance` | source-verified | Pass |
| Liabilities | Shortfall buyback and losses beyond margin become `accounts_payable`; defaulted co-op calls persist a recoverable debt marker | `marketing-contracts.ts:1328-1364`; `market-system.ts:1223-1230`; `src/farmbench/engine/coop-system.ts#coopCallDebtKey` | source-verified | Pass |
| Fees | Forward cancellation fee is catalog-banded with out-of-band overrides flagged; futures/option exchange fees are engine-computed from notional | `marketing-contracts.ts:1605-1640`; `markets.ts#exchangeFeeCents` | source-verified | Pass |
| NAV - holding | Co-op equity is a NAV bucket at the haircut (`par` liquidation haircut), included in `computeNav` | `scoring.ts:327,847-883,994` | source-verified | Pass |
| NAV - forced | Forced-liquidation breakdown includes the same co-op bucket; `navFor` basis-tags each total and asserts safe integers | `scoring.ts:1765`; `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents` | source-verified | Pass |
| Repeat cycle | Contract/position ids are deterministic with collision avoidance; year-keyed once-guards prevent duplicate patronage/call/failure postings; option expiry series rolls forward one year after the listed date | `advanced-systems.ts:904-914`; `transfers-night.ts`; `coop-system.ts` guards; `options.ts#optionContractExpirySeries` | source-verified | Pass |
| Failure recovery | Insufficient cash on a call defers up to the cap then defaults with a recoverable marker; margin calls have a 3-night cure tool; out-of-band settlements return sessions to `refused` with `reopen_negotiation` | `coop-system.ts#settleDueCoopCapitalCalls`; `market-system.ts#FUTURES_MARGIN_CURE_DAYS`; `advanced-systems.ts:693-716` | source-verified | Pass |
| Day 365 | Patronage settles on day 365 before the tax audit; futures and options carry expiry across the year boundary through absolute run-day arithmetic | `src/farmbench/engine/finance-system.ts:166-186`; `options.ts#optionContractExpirySeries` | source-verified | Pass |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit figure or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** Source shows the accounting identities are closed (balanced postings, once-keyed settlements, both NAV bases include the same co-op bucket), but neither generic reference profitability nor one seed can establish this persona's profitability, and no run was executed in this audit. A fixed-seed 365-day probe would be required.
