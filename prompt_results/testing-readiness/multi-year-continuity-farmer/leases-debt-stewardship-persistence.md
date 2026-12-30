# Leases, debt, and stewardship

## Scope

Lease renewal/notice cycles, property tax and term-debt carry-forward, deferred-upkeep accrual/haircuts, and what `buildStewardshipReport` exposes for a multi-year run.

Docs: `lat.md/land-water.md#Land, leases, and water#Leases`, `lat.md/finance.md#Finance and capital#Obligations, tax, and bankruptcy`, `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep`, `lat.md/runner-scripts.md#Scripted runs and runners#Difficulty, conduct, and stewardship`, `lat.md/scoring.md#Scoring and outcomes`.

Source: `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay`, `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, `src/farmbench/engine/lease-engine.ts#leaseRenewalTerms`, `src/farmbench/engine/property-tax.ts#applyPropertyTax`, `src/farmbench/engine/tax.ts#taxYearFor`, `src/farmbench/engine/tax.ts#postTaxDepreciationNight`, `src/farmbench/engine/upkeep.ts` (`deferUpkeepItem`, `upkeepTimeWeightedDebtPoints`, `postUpkeepTimeWeightedAccrual`, `assetDebtHaircutPct`), `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`, `src/farmbench/runner/stewardship.ts#buildStewardshipReport`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## What persisted / what reset

| Behaviour | Result | Evidence |
|---|---|---|
| Lease notice deadline | `leaseNoticeRequiredDay() = 185`; a missed notice auto-renews with a 5% rent uplift (`MISSED_NOTICE_RENT_UPLIFT_PCT`) | `source-verified` |
| Missed-notice rollover | `missedNoticeRecurrenceDay(365)` returns `185`, and `renewLeasesOnNoticeDay` stamps `noticeYearIndex/yearIndex = clock.yearIndex + 1` and `renewalYearIndex` | `source-verified`, `runtime-probed` |
| Lease term persistence | Starting parcel `home_place_40` has an active lease; the day-185 renewal consumes/clears term notices so a stale notice cannot end a later term | `source-verified` |
| Property tax | Accrues once on day 1 per `propertyTaxAccrualYearIndex`; installments reset to 0 for the new year; due day 31/214; once-keyed settlement per `(year, installment)` | `source-verified` |
| Term loans / debt | `finance.debtCents` and term loans persist in state; interest accrual and loan maturity use `dueYearIndex`/`dueDay` | `source-verified` |
| Tax depreciation | `postTaxDepreciationNight` posts once per `clock.yearIndex` and `taxYearFor` maps year index to a tax year; carry-forward works | `source-verified` |
| Deferred-upkeep flat accrual | `applyUpkeepDeferredAccrual` uses year-keyed totals/caps (`upkeep_accrual_total:<year>`, `upkeep_accrual_cap:<year>`) and continues in each new year | `source-verified` |
| Deferred-upkeep time-weighted accrual | `UpkeepItem.deferredFromDay` stores only day-of-year (1..365) and `upkeepTimeWeightedDebtPoints` subtracts `currentDay - fromDay`; an item deferred `0/355` has 0 incremental weight at `1/5` (expected 15 elapsed days / 9 points) | `source-verified`, `runtime-probed` |
| Asset-debt haircut | `assetDebtHaircutPct` is computed and surfaced by `buildObservation` (`assetHaircutPct`), but no NAV/scoring path consumes it | `source-verified` |
| `buildStewardshipReport` | Compares opening/terminal organic matter, compaction, erosion, welfare, reputation, NAV. It does not report outstanding debt, deferred-upkeep points, lease status, certification status, or stored/perennial inventory; only `season/attempt.ts` calls it, not `runScriptedFarmYears` | `source-verified` |

## Findings for this area

- **High — upkeep time-weighted debt resets at the year boundary.** This makes multi-year deferral cheaper than documented and creates two disagreeing accrual paths. Fix is F1 in [findings-and-fixes.md](findings-and-fixes.md).
- **Medium — asset debt haircut is advisory only.** The documented `assetDebtHaircutPct` consequence never reaches NAV. Fix is F5 in [findings-and-fixes.md](findings-and-fixes.md).
- **Medium — stewardship report omits multi-year liabilities/tenure state.** Fix is F4 in [findings-and-fixes.md](findings-and-fixes.md).
- **No reset found** for lease renewals, property-tax installment resets, tax-year markers, or term-loan principal.

## Runtime status

- `bun test tests/unit/engine/upkeep.test.ts` — pass (does not cover cross-year `deferredFromDay`).
- `bun /tmp/multiyear_probe.ts` — upkeep, lease, and stewardship outputs recorded in [verification.md](verification.md).

