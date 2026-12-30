# Stage 7 — Profit and repeatability

**Audit header:** seed 1 (not executed), ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: **source-verified** only. Runtime probe: not
performed.

## Scope

Reconcile patronage, contract receipts, hedge P&L, margins, fees, and liabilities
in both NAV bases; repeat a contract/position cycle and test default, shortfall,
expiry, and insufficient-cash recovery through day 365.

## NAV reconciliation (source-derived, both bases)

`scoring.ts#computeDetailedNav` → `assembleNav`; `RAW_HAIRCUTS` is all 1 (holding)
and `FORCED_LIQUIDATION_HAIRCUTS` supplies the forced basis.

| Economic item | NAV bucket / source | Holding | Forced | Ledger/state truth | Evidence |
|---|---|---|---|---|---|
| Co-op equity | `coopEquity` via `coopEquityValueCents(equityCents)` (15% haircut) | already haircut | ×1 (haircut already applied) | `extendedSystems.coop.equityCents` == `coop_equity` ledger; `assertCoopState` | source-verified |
| Contract receipts (deferred-pay receivable) | `receivables` = `accountBalance('receivables') + exportReceivable` | ×1 | ×1 | `market.contracts[].receivableCents` and ledger | source-verified |
| Forward settlement cash | `cash` (finance.cashCents) | ×1 | ×1 | `finance.cashCents` refreshed from ledger | source-verified |
| Hedge P&L (futures/options) | `margin` bucket = `futuresMarginAssetCents` + `openPositionMarkToMarketCents` | ×1 | ×1 | mark equals engine quote; realized once at close/expiry | source-verified |
| Futures/option margin cash | `margin` ledger balance in the same bucket | ×1 | ×1 | `margin` account; released at close/expiry | source-verified |
| Option premium | `marketing` expense/income at open; long mark asset in `margin` bucket | mark entered once | ×1 | `state.options.positions[].premiumCentsPerUnit` | source-verified |
| Fees | `marketing` / `professional_fees` (HTA lock/basis lock/roll/cancel/exchange) | reduces cash/P&L | ×1 | ledger postings with once keys | source-verified |
| Shortfall buyback | `marketing` debit (cash or `accounts_payable` via `payOrAccrue`) | cash/AP | ×1 | contract `shortfallQuantity`, `settlementCents` | source-verified |
| Co-op call default debt | `accounts_payable` (payable leg) + `losses` | liability via `obligations` | ×1 | `coop_call_default_cents` and payable markers | source-verified |
| Option/futures settlement losses | loss beyond margin becomes `accounts_payable` in `futuresSettlementEntries` | via obligations | ×1 | chain balances (see stage-4) | source-verified |

Stated caveats (source-level, cannot be confirmed without a run):

- The NAV buckets are signed and additive; open marks and realized postings are
  not double-counted because close/expiry posts `futuresSettlementEntries` once
  and removes the position.
- `patronageNight` credits both `cash` and `coop_equity` against
  `coop_patronage`, so the taxable-in-cash leg and the equity leg are both
  reflected in NAV once.
- The 365-night day-365 ordering (patronage before tax audit) is explicit in
  `finance-system.ts#createFinanceSystem`.
- `FORCED_LIQUIDATION_HAIRCUTS` does not double haircut co-op equity; the 15%
  haircut is already in `coopEquityValueCents`.

## Recovery paths (source-derived)

| Path | Reachable trigger | Engine result / recovery | Evidence |
|---|---|---|---|
| Contract default (seller shortfall) | delivery day with insufficient/blocked/quality-rejected inventory | `payOrAccrue` buyback (`spot + 15c` × terms factor); `seller_shortfall:<id>`; `CONTRACT_DEFAULT` notice; contract `defaulted`; `pay_off_lien` hint on lien block | source-verified |
| Force-majeure relief | `file_force_majeure` (requires ≥1 non-trafficable field) → `claim_force_majeure` | sets `relieved`; due-date reconciliation posts the fee band once — **but C-01 currently makes the post-reconciliation state invariant-invalid** | source-verified |
| Option expiry | `settle_option` or Night lifecycle | auto-settled at engine mark; long in-the-money exercises, otherwise expires; short only after expiry; margin released | source-verified |
| Futures expiry / margin call | Night expiry or `enforceFuturesMaintenance` | margin call notice with 3-day cure (`deposit_futures_margin`), then forced liquidation via the same balanced helper; over-margin loss accrues to `accounts_payable` | source-verified |
| Insufficient cash on a call/seat | `coop_capital_call`, `join_coop`, `sign_marketing_contract` fee branches | specific `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`, required/shortfall cents; no mutation | source-verified |
| Insufficient cash on roll/cancel | `roll_forward_contract` / `cancel_forward_contract` | `INSUFFICIENT_FUNDS` before ledger posts | source-verified |
| Insufficient inventory on negotiated sale | `settle_negotiated_sale` | `INVENTORY_SHORT` before sale | source-verified |
| Repeated contract/position cycle | unique ids (`FWD-...`, `nextFuturesPositionId`, `nextMonotonicSequence('OPT-')`, monotonic `POST-` ledger sequence) | retires and new ids cannot collide; `COOPCALL-ENGINE-<year>` is intentionally one per year | source-verified |

## Repeatability and day-365 conclusion

- **Source-level:** the secondary cycle is supported (monotonic ids, completed
  contract statuses, retired futures positions, option ids retained after
  settlement, `htaLockFee` once key, `CTA` collection once keys).
- **Blocking defect for repeatability through day 365:** **C-01** — once a
  `claim_force_majeure` relief contract reaches its delivery date, the Night
  reconciliation rewrites it to `settled` with `deliveredQuantity 0` and the
  validation hub throws. This is a terminal harness-level failure before day 365
  for any run that exercises the advertised force-majeure path.
- **Not established:** profitability or persona economic viability on seed 1.
  There was no fixed-seed 365-day probe, and the prompt explicitly forbids
  treating generic reference profitability as evidence.

## Gate verdict (this pass)

- Exposed / Reachable: pass for the recurring contract, option and futures
  cycles except H-01 and M-02/M-03.
- Executed / Effective: source wiring is present; **C-01** prevents the force-
  majeure cycle from completing; no runtime confirmation of the other cycles.
- Observable: pass (read tools and notices).
- Settled / durable: ledger postings and NAV buckets reconcile at the source
  level; C-01 breaks durability for the relieved path.
- Repeatable / economical: **not verified** — requires an operator-authorized
  fixed-seed 365-day probe.
- **Stage status: not verifiable for economics; partially functional for
  technical support.**
