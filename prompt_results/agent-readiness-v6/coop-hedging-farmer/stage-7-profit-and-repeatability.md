# Stage 7 - Profit and repeatability

Persona record: seed `1` (fixed; **no run executed**), ruleset `realism_v1`, `standard` opening, 365-day horizon.
Verdict: **Not verifiable** - no fixed-seed 365-day persona run exists and none was executed; several settlement defects make any economic result untrustworthy anyway.

## Scope

Reconcile patronage, contract receipts, hedge P&L, margins, fees and liabilities in both NAV bases; repeat a contract/position cycle; and test default, shortfall, expiry and insufficient-cash recovery through day 365.

## Evidence matrix

| Gate | What is checked | Registration/availability | Handler/engine | Mutation | Night caller | Persisted state and invariants | Observation | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Effective | patronage | co-op tools | delivery split + day-365 fallback | cash/equity | finance Night (day 365, before tax audit) | `patronizedBushels <= deliveredBushels`, one settlement per year | co-op slice | `coop_patronage` income; `coop_equity` at 85% | `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | source-verified |
| Effective | contract receipts | forward tools | delivery posts cash or receivables; payment day collects | inventory/cash | market phase pass | contract invariant + receivable invariant | deadlines | receivables at par; deferred clawback only in terminal settlement | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | source-verified |
| Effective | hedge P&L | futures/options tools | settlement entries balance margin, P&L, other income and AP | margin/cash/AP | market Night | **no futures-position invariant** (CH-05) | `get_futures_positions`, `get_options` | **not in NAV** (CH-06) | `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | source-verified |
| Effective | fees | roll/cancel/min-price post; HTA lock, basis lock, deferred storage do not | - | marketing/cash | - | - | - | fee not charged (CH-18) | `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` | source-verified |
| Effective | liabilities | call payable posts to `accounts_payable`; buyback posts through `payOrAccrue`; losses beyond futures margin post AP | - | AP | - | obligations bucket in NAV | payable wall | both bases | `src/farmbench/engine/ledger.ts#payOrAccrue` | source-verified |
| Repeatable | second cycle | the same tools accept a second contract/position; option ids are monotonic; futures ids are count-based (collision, CH-05) | - | - | - | - | - | - | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified |
| Repeatable | failure recovery | shortfall marks the contract defaulted and books a payable; a buyer default can be appealed; an accepted out-of-band negotiation returns to refused; a co-op call defaults after four deferrals | - | - | - | - | notices name enabling tools | - | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | source-verified |
| Repeatable | 365-day terminal | the dispatcher clamps sleep/advance to the horizon; positions can outlive it | - | - | - | - | - | terminal NAV omits their value | `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` | source-verified |
| Economical | persona margin | no persona artifact exists | - | - | - | - | - | - | - | **not verifiable** |

## Full trace and reconciliation

- **Patronage:** delivery pays 5c/bu split 50/50; cash lands in `cash` and `coop_patronage` income, equity in `coop_equity` and the co-op asset. NAV counts the cash fully, the equity at 85%, and the tax audit sees the income. The year-end fallback pays only unpatronized bushels and stamps the year even when the total is zero.
- **Contract receipts:** a cash contract posts `cash`/`crop_sales`; a deferred-pay contract posts `receivables`/`crop_sales` and later `cash`/`receivables`. A shortfall posts a marketing expense and a cash or AP credit. The receipt lines (gross, shrink, drying, penalty, net) reconcile to the contract's `settlementCents`.
- **Hedge P&L:** futures open posts margin; close/settlement posts cash `max(0, margin+pnl)`, releases margin, books P&L to `other_income` or `marketing`, and any excess loss to `accounts_payable`. Options post premium and short margin; expiry releases margin and pays/keeps intrinsic.
- **Both NAV bases:** the holding mark prices co-op equity at 85%, receivables and margin at par, and includes liabilities through obligations. The forced basis haircuts inventory/machinery/structures/land/livestock/growing crops/perennials, but not co-op equity, receivables, prepaid or margin. Open futures/option value is in neither.
- **Repeat cycle:** nothing in the registry prevents a second forward, option or futures cycle; the only repeat hazards are the futures id reuse and the cancel/relieve invariant rejection.
- **Failure paths:** shortfall, default, expiry and insufficient cash each have a source path, but the shortfall path can corrupt the contract invariant (CH-01) and the default path misattributes to the buyer (CH-04).

## Defects and notes

- **CH-06 (Medium):** open derivative value is missing from NAV, so the terminal score does not reconcile hedge P&L; a losing position that outlives day 365 is invisible to the score and the bankruptcy gate.
- **CH-03 (High; latent Critical):** a sign/cancel cycle monetizes the 4.5% forward premium (`0.045 x spot - 27.5c/bu`; soybean at the catalog base 1150c is +24.5c/bu) once the status invariant is repaired.
- **CH-22 (Medium):** the committed counterfactual artifact's hedging lenses are label-only. `futures-margin-liquidation-farmer`, `34-forward-hta-min-price-farmer` and `44-negotiated-sale-farmer` all reduce to the same `marketLens` transform (a 100-bu corn lot with the market price at 550 vs 300) and produce byte-identical careful/control hashes (`73170c7c...` / `1380e027...`) and the same 14,949c delta in `docs/reference/scripted-year-baseline.json` (seed 3). `37-coop-patronage-farmer` is a generic lot-value/grade sale lens, not a patronage lens. These lanes do not exercise forwards, negotiation, futures margin or patronage.
- **Note (committed-artifact):** the generic standard scripted year is unprofitable on seeds 1-3 (profit -23,045,970 / -27,508,202 / -16,597,981 cents against a 35,110,638-cent opening NAV) and harvests zero crop lots; it is not evidence for or against this persona.

## Residual risk

- No 365-day run, no persona baseline, no second cycle, no terminal-state artifact: economic viability is genuinely unknown.
- Even with a run, CH-01/CH-03/CH-06 would have to be fixed before the result could be trusted.
