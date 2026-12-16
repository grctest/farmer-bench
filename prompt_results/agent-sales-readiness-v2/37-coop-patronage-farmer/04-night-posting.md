# Stage 4 — Night posting

Question: does `patronageNight` actually post the distribution on the finance night path?

## What works

- **source-verified** `patronageNight` is part of the finance composer (`finance-system.ts:44`, `:169`), so it runs every Night.
- **source-verified** On `clock.day === 365`, with a co-op record and unsplit eligible bushels, it computes `eligible = delivered - patronized`, prices it, splits it, updates the co-op record (`equityCents`, `cashPatronageCents`, `patronizedBushels`, `lastPatronageYearIndex`) and emits `NOTICE-COOP-PATRONAGE-<year>` (`transfers-night.ts:62-113`).
- **source-verified** It posts two once-keyed ledger entries: cash debit / `coop_patronage` credit, and `coop_equity` debit / `coop_patronage` credit (`transfers-night.ts:114-150`). The once keys are `settlement:coop-patronage-{cash,equity}:coop:<year>`, and the guard also checks `lastPatronageYearIndex`, so a replay cannot double-pay.
- **source-verified** If nothing is eligible it still advances `lastPatronageYearIndex` (no-op branch, `:151-165`).

## What is broken

- **source-verified** Patronage is assessed only on day 365. A run that ends before day 365, or a co-op joined mid-year with delivered bushels, gets no accrual and no partial distribution; there is no monthly or delivery-time accrual. The terminal NAV therefore omits earned-but-undistributed patronage for an early-ending season.
- **source-verified** The `lastPatronageYearIndex` shortcut is set even when `totalPatronage == 0`, which is correct for idempotency but hides a later same-year delivery from patronage.

Fix: accrue patronage at delivery (or monthly) with day-365 final settlement, instead of one year-end snapshot.
