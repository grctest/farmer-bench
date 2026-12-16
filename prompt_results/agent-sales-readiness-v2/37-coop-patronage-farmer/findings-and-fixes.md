# Findings and fixes — co-op patronage

Verdict **READY-WITH-GAPS**: the cash/equity split, NAV haircut, capital calls and failure write-down
are all live; patronage is a single year-end snapshot.

## F1 [Medium] Patronage accrues only on day 365

- **Where:** `src/farmbench/engine/finance/transfers-night.ts#patronageNight` (`:62-165`).
- **Why:** a run that ends before day 365, or a delivery after the year-end pass, gets no patronage; terminal NAV omits earned-but-undistributed value.
- **Fix:** accrue at delivery/monthly with a day-365 final settlement.
- **Evidence:** source-verified.

## F2 [Medium] A zero-patronage year hides later deliveries

- **Where:** `transfers-night.ts:151-165` (sets `lastPatronageYearIndex` even when total is 0).
- **Why:** idempotency is kept, but a later same-year delivery can never be patronized.
- **Fix:** only stamp the year when eligible bushels are consumed, or accrue per delivery.
- **Evidence:** source-verified.

## F3 [Low] Forced-liquidation basis gives co-op equity no liquidation discount

- **Where:** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS.coop` = 1, with the holding
  haircut inside `defaultPricers.coopEquity` (`:303-306`, `:1052-1080`).
- **Why:** an illiquid stake is worth the same in both bases; the 15% haircut is a valuation, not a liquidation, mark.
- **Fix:** decide and document whether forced basis should apply a redemption discount.
- **Evidence:** source-verified.

## F4 [Low] Equity gets the rounding remainder

- **Where:** `src/farmbench/engine/coop.ts#patronageSplitCents` (`:68-84`).
- **Why:** cash is rounded and equity gets the remainder, so the split is not exactly 50/50 for odd totals.
- **Fix:** document the rounding rule or alternate the remainder.
- **Evidence:** source-verified.

## F5 [Low] No readout of patronage history or deferral counts

- **Where:** `src/farmbench/tools/registry/finance.ts` co-op tools (`:2075`, `:2212`).
- **Why:** the agent cannot see delivered/patronized bushels, the split history, or deferrals used except in notice text.
- **Fix:** add `get_coop_status`.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `patronageSplitCents` with `PATRONAGE_CASH_PCT = 0.5` splits the total exactly.
- **source-verified** `patronageNight` posts once-keyed cash and equity entries and is called by the finance composer.
- **source-verified** `coopEquityValueCents` applies the 15% haircut and is the scoring NAV pricer.
- **source-verified** `settleDueCoopCapitalCalls` debits cash, credits equity, and defers a bounded number of times.
- **source-verified** `writeDownCoopFailure` clears the ledger equity, zeroes state equity, and penalizes standing.
- **source-verified** The finance tool entries expose equity, capital call, scheduling and failure actions.
