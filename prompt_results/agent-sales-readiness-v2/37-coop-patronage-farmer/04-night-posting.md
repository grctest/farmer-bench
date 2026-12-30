# Stage 4 — Night posting

*Does `patronageNight` actually post the distribution on the finance night
path?*

## Design intent

- `lat.md/finance.md:23`: day 365 is special — patronage settles after the tax
  audit on ordinary nights but **before** it on the final night, so cooperative
  cash is included in measured income.
- `lat.md/finance-night.md:39`: the composer runs patronage before the tax audit
  on day 365.
- `lat.md/community-welfare.md:37`: the day-365 Night pass is the single payer of
  cash and allocated equity; both legs are taxable on receipt.

## Source-verified

- Composer: `src/farmbench/engine/finance-system.ts#createFinanceSystem`
  (lines 156–171). On `clock.day === 365`, `taxAuditNight` is deferred until
  after `patronageNight`; other nights keep the historical order.
- Payer: `src/farmbench/engine/finance/transfers-night.ts#patronageNight`
  (line 78). It is imported and invoked at `finance-system.ts:167`.
- Once-per-year guard: `coop.lastPatronageYearIndex !== clock.yearIndex` plus
  ledger `onceKey`s `settlement:coop-patronage-cash:...` and
  `...-equity:...`, so a second Night pass cannot pay twice.
- Tax base: `src/farmbench/engine/finance/transfers-night.ts#taxableIncomeIncludingPatronageCents`
  (line 44) includes `coop_patronage`; `src/farmbench/engine/tax.ts`
  `TAX_INCOME_ACCOUNTS` (line ~112) also includes `coop_patronage`.

## Runtime-probed (`--seed 1`)

`run/probe-coop-season.output.txt` (day 365 Night tick):

- Before: `ledgerCoopPatronage: 0`, `cashPatronageCents: 0`,
  `patronizedBushels: 0`, `taxableIncomeIncludingPatronageCents: 225000`.
- After: `ledgerCoopPatronage: 25000`, `cashPatronageCents: 12500`,
  `patronizedBushels: 5000`, `lastPatronageYearIndex: 0`,
  `taxableIncomeIncludingPatronageCents: 250000`.
- Two ledger postings were written (cash leg and equity leg, both crediting
  `coop_patronage`), and the `COOP_PATRONAGE` notice was filed.
- Taxable income rose by the full 25,000c — i.e. the cash **and** equity legs
  are measured as income on receipt, matching the documentation.

## What works

- `patronageNight` is live on the finance Night path, at the documented day-365
  slot and before the tax audit.
- Both cash and equity legs are posted to the ledger and counted in taxable
  income.
- The once-per-year guard and `patronizedBushels` watermark prevent double
  payment.

## What is broken or missing for an agent

1. **`patronageNight` does not gate on live membership.** It runs whenever
   `extendedSystems.coop !== undefined`, so a member who failed or departed
   during the year can still be paid year-end patronage on bushels delivered
   earlier (see Stage 6 and `findings-and-fixes.md` F1). The `patronageNight`
   condition should also require `coopMembershipActive(state)`.

2. **Cash-flow projection is payables-only by design.** `project_cash_flow`
   documents "receivables and scheduled income are not modeled", so the day-365
   patronage inflow is not in the projection. This is an intentional limitation,
   not a defect; an agent reads `patronageDueCents` from `get_observation`
   instead.

## Fix summary

| Severity | Location | Fix |
|---|---|---|
| P1 (shared with F1) | `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | Skip payment when `!coopMembershipActive(state)` (keep marking the year settled) |
