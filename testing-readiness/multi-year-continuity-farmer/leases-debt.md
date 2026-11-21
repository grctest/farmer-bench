# Leases / debt (and upkeep, tax, stewardship)

**Classification: PARTIAL** for leases/debt/tax; **UNGUARDED** for time-weighted upkeep debt; **PARTIAL** for `buildStewardshipReport` coverage.

Intent: `lat.md/land-water.md#Land, leases, and water#Leases`, `lat.md/finance.md#Finance and capital#Credit and debt` and `#Obligations, tax, and bankruptcy`, `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep`, `lat.md/runner-scripts.md#...#Difficulty, conduct, and stewardship`.

## What persists vs resets

| Item | Persisted / reset | Evidence |
|---|---|---|
| Lease rent / obligations | Carry forward | 2-year seed-1 probe: `rentCostsCents 900,000 → 1,800,000` exactly doubled |
| Term debt | Carries forward and grows | Probe: `debtCents 0 (1 yr) → 2,147,153 (2 yr)`; `src/farmbench/engine/finance.ts#issueTermLoan/#accrueInterest/#serviceDueTermLoans` |
| Property tax / tax filings | Year-keyed at day 365 | `src/farmbench/engine/tax.ts:178#postYearEndTaxExtension` (`:182` day-365 gate, `:187` `yearIndex` in filed key); `src/farmbench/engine/property-tax.ts#applyPropertyTax` settles Nightly |
| Lease renewal / notice state | Persists, but recurrence bugs | `src/farmbench/engine/leases.ts:14#leaseNoticeRequiredDay` = 185; `:51#missedNoticeRecurrenceDay`. Probe: `(185)=370`, `(365)=550`, `(550)=735` — recurrence lands beyond the 365-day crop year; helper has no production callers (only public barrels) |
| Renewal application | Does not advance rent/day state correctly | `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (~`:992-1042`) only bumps notice/renewal day fields; `leaseRenewalTerms` rent/score are notice-only — v2 pure-tenant F8 |
| Deadline visibility at boundary | Mis-stamped year | `src/farmbench/engine/observe.ts:1392-1407` pushes `lease_notice`/`lease_renewal` with `yearIndex` = **current** year, not the stored due year. `daysUntilYearDay` (`:1290`) cross-year math is correct, but the supplied year is wrong at the boundary |
| Base upkeep accrual | Persists (no day delta) | `src/farmbench/engine/finance-upkeep.ts:13#applyUpkeepDeferredAccrual` posts from `upkeepDebtByCategory` points nightly; no year reset |
| Time-weighted upkeep debt | **Resets to 0 at boundary** | `src/farmbench/engine/upkeep.ts:315#upkeepTimeWeightedDebtPoints` uses `Math.max(0, currentDay - deferredFromDay)` at `:326`, called with `clock.day` at `:354`. Probe (deferred@day350): day360 `20`, day365 `30`, day1 **0**, day10 **0** |
| Asset haircut | Persists with debt points | `upkeep.ts:219#assetDebtHaircutPct`; probe `assetDebtHaircutPct(10)=0.01` |
| `completeUpkeepItem` | No tool (v2 RF-6) | `upkeep.ts:164` exported only through public barrels; no registration in `src/farmbench/tools/registry` |
| Stewardship report | No explicit lease/debt/upkeep fields | `src/farmbench/runner/stewardship.ts:7-17#StewardshipReport` exposes only horizon, soil OM/delta, compaction, erosion, welfare, reputation, NAV, NAV delta. Probe keys confirm. These obligations affect it only indirectly through `navCents`/`navDeltaCents` |

## Reality check

- Rent doubling and debt accumulation in the 2-year scripted probe confirm that lease and debt *state* carries forward; no reset was observed.
- The genuine boundary defects are in **age/day arithmetic**: `missedNoticeRecurrenceDay(365)=550` (outside the crop year), `namedDeadlines` stamping current-year, and time-weighted upkeep debt resetting to zero. These mirror the work-order carry-over pattern.
- `buildStewardshipReport` is described in `lat.md/runner-scripts.md:41` as "the multi-year view", but it is a single opening-vs-terminal delta with `horizonDays` supplied by the caller (`:44-76`); it does not aggregate per-year rent, debt, or upkeep. Classified Partial for the prompt's claim that it "reflects them."
- Vendor note: `agent-readiness-v2/land-expansion-leasing-farmer` and `pure-tenant-farmer` record many dead lease helpers and NAV gaps; the current tree now has a `termLoanDebt` NAV bucket in `scoring.ts` (probe showed `termLoanDebt:0` line), so the specific "no term-loan bucket" statement in v2 is stale, while the lease-notice/NAV-rent issues remain.

## Proposed fixes (prose, not applied)

- `missedNoticeRecurrenceDay` (`leases.ts:51-56`): compute the next term's notice deadline with `absoluteRunDay`-style arithmetic and clamp into `[1,365]` of the correct year; wire it into `renewLeasesOnNoticeDay` (currently dead) and persist renewed rent/`structure`/`terms.renews`.
- `observe.ts#namedDeadlines`: pass each lease/insurance record's stored due `yearIndex` (not the current one); add dated rent-installment deadlines from `upcomingObligationItems`.
- `upkeep.ts#upkeepTimeWeightedDebtPoints`: thread a year-aware ordinal (or `deferredYearIndex`) so `currentOrdinal - deferredOrdinal` survives rollover; keep the `realism_v1` gating unchanged.
- `stewardship.ts#StewardshipReport`: add explicit `rentPaidCents`, `debtCents`, and `upkeepDebtCents` fields derived from the terminal state/ledger so the report reflects lease/debt/upkeep directly rather than only through NAV.

## Runtime evidence

`missedNoticeRecurrenceDay` and `upkeepTimeWeightedDebtPoints` probes above; 2-year scripted rent/debt figures; stewardship key probe. Full lease-renewal Night behavior is code-traced, not probed end-to-end.

## Cross-relevance

`agent-readiness-v2/pure-tenant-farmer/findings-and-fixes.md` F3, F6, F7, F8, F15; `agent-readiness-v2/land-expansion-leasing-farmer/findings-and-fixes.md` LE-07, LE-09, LE-11; `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md` RF-6. `lat.md/agent-readiness.md:15` notes `autoResumeDecision`/NAV gaps.
