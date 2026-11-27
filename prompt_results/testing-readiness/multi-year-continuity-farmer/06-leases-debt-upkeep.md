# 06 — Leases, debt, upkeep, and tax carry-forward

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/land-water.md#Leases`, `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`.

## Observed implementation

- `src/farmbench/engine/leases.ts:52-56` — `missedNoticeRecurrenceDay(termEndDay)` returns `termEndDay <= 365 ? LEASE_NOTICE_DAY : termEndDay + LEASE_NOTICE_DAY`, so a missed notice recurs into the next term rather than resetting.
- `src/farmbench/engine/upkeep.ts:20-33` — deferred upkeep books `debtCents` only when deferred; `:265-268` `assetDebtHaircutPct(debtPoints)` caps the haircut at 30%; `:302-317` totals per-category debt and `:350-371` computes time-weighted accrual.
- `src/farmbench/engine/tax.ts:550` — `propertyTaxLiabilityCents`; `src/farmbench/engine/finance/obligations-night.ts:206-210` carries `propertyTaxAccruedCents` by `propertyTaxAccrualYearIndex`.
- `src/farmbench/runner/stewardship.ts:44` — `buildStewardshipReport` composes the multi-year report.

## Assessment

Notice recurrence, upkeep-debt haircuts, tax accrual and stewardship reporting all carry year context explicitly. No reset-at-boundary defect found in source.
