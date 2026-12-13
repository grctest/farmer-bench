# Findings and fixes - co-op capital call and default

Re-ranked from current source. COOP-01, COOP-03, COOP-04 and COOP-05 are resolved; COOP-02 is
partially resolved.

Counts: Critical 0, High 0, Medium 3, Low 0.

---

## COOP-06 - Medium - Manual scheduling does not share the engine's year guard

**Where:** `src/farmbench/tools/registry/finance.ts#schedule_coop_capital_call` writes
`COOPCALL-ENGINE-<dueYearIndex>` but not `coop_call_scheduled:<year>`;
`src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall` guards only on that key
(plus the id).

**Why it matters:** schedule a call early (e.g. day 355 -> due next year), pay it before day
30 of that year, and the engine's day-30 pass finds neither the key nor the item and issues
the same year's call again. That is a second call in one year - COOP-02 re-derived - and the
second amount is 10% of the then-current equity.

**Fix:** have the manual tool write the same `coop_call_scheduled:<dueYearIndex>` key (or
delegate to `scheduleEngineCoopCapitalCall` with the target year), and keep the id-year
uniqueness check.

**Positive regression:** schedule early, pay, then run day 30: no second call is scheduled and the guard key is present.
**Negative regression:** scheduling when the engine already issued the call is still refused with `CALL_ALREADY_SCHEDULED`.

---

## COOP-07 - Medium - Defaulted call debt is off-ledger and outside NAV

**Where:** `src/farmbench/engine/coop-system.ts#applyCoopCallDefault` writes only
`programsState.funds[coopCallDebtKey(year)] = amount` and a 5%-of-equity ledger loss; no
ledger liability is posted.

**Why it matters:** the member still owes the unpaid call (`pay_coop_call` expects it), but NAV and the balance sheet do not carry the obligation, so a defaulted farm looks better than it is until it pays. The only booked cost of the default is the 5% equity forfeiture plus standing.

**Fix:** post the unpaid call as a liability (e.g. `coop_payable` / `accounts_payable`) when defaulting and settle it in `pay_coop_call`, or include the funds key in the NAV liability bucket with a live producer/consumer pair.

**Positive regression:** after a default NAV liabilities increase by the unpaid call, and paying removes them.
**Negative regression:** a paid call leaves no debt key and no extra liability; the 5% equity penalty is unchanged.

---

## COOP-08 - Medium - A default can be stranded at the year boundary or attributed to the wrong year

**Where:** `src/farmbench/engine/coop-system.ts#settleOverdueCoopCalls` (no due-date check,
uses `clock.yearIndex` for the default key) and
`src/farmbench/tools/registry/finance.ts#pay_coop_call` (reads only
`coopCallDebtKey(state.clock.yearIndex)`, takes no year argument).

**Why it matters:** a call defaulted late in year N is recorded under year N; from day 1 of
year N+1 `pay_coop_call` looks at year N+1's key, reports `NO_DEFAULT`, and the year-N debt can never be paid. Conversely, a call due in a future year can be defaulted early (once its deferral count exceeds the cap) and stamped with the current year. `coopDefaultExposure` also only reads the current year.

**Fix:** default only items whose due date has passed; key the default/debt by the call's due year (or by call id); let `pay_coop_call` accept an optional year or settle all outstanding `coop_call_default_cents:*` keys.

**Positive regression:** a year-N default remains payable in year N+1 by an explicit year or by an all-years settlement.
**Negative regression:** a future-year call is not defaulted before its due day, and a current-year default pays exactly once.
