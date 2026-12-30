# 12. Profit, invariants and repeatability

## Scope

Reconcile a 365-day year through acquisition, fuel, maintenance, repair, lay-up and sale/auction, then receivables and NAV; prove hours, condition and service clock persist; prove guard paths fail safe; confirm invariants and scoring include the asset and its costs. Report technical support and economic viability separately.

## Evidence matrix

| Gate | Engine symbol | What is checked | Evidence |
|---|---|---|---|
| Asset in NAV | `scoreFarmRun` -> `collectRawSums` | machinery contributes `machine.resaleValueCents`; structures/inventory/livestock add to the same NAV buckets | `source-verified` |
| Asset in invariants | `assertStateInvariants` (`state/invariants.ts`), `invariants-extra.ts` | machine uniques, non-negative condition/resale, maintenance state, purchase basis, install seam, derived resale equal to the recomputed basis | `source-verified` |
| Cross-tick persistence | `runTick`, `FarmState.machinery.machines` | `engineHours`, `condition`, `odometerKm`, `lastServiceEngineHours`, `calibrationDays`, `coldExposureCount`, `laidUp` are serialised in state | `source-verified` |
| Year boundary | `clock.ts` `advancePhase` (day 365 -> yearIndex+1) | `machineAgeYearsAt`, `layUpProtectionActive` and `coldExposureCount` reset use `clock.yearIndex`; `availableDay/YearIndex` persists across the boundary | `source-verified` |
| Horizon guard | `buy_machine`/`lease_machine` | orders whose arrival ordinal > 365 are refused; a 21-day lead ordered after day 344 cannot clear the season | `source-verified` |
| No runtime harness faults | — | **not probed** | `runtime-probed` not performed |

## Economic arithmetic (source-derived, not a profitability claim)

| Item | Value |
|---|---|
| Standard opening cash | 10,000,000 c |
| New 300-hp tractor | 16,000,000 c (needs financing or lease) |
| Used 300-hp tractor | 8,400,000 c, arriving condition 58 / 2000 h, NAV 3,480,000 c |
| Lease | 360,000 c month 1 + 11 x 360,000 = 4,320,000 c (12 months, leased = 0 NAV) |
| Fuel | 26 L/h; yard delivery 135 c/L at 1000 L (5% bulk) or 132 c/L at 500 L (2%) |
| Repair | quote from `realisticResaleValueCents`; dealer takes 2-4 days plus parts delay |
| Lay-up | 8,500 c per machine-year, requires an intact machine shed |
| Sale | net of 3% commission and 15,000 c transport; appraisal haircut 25% |

The 21-day lead forces ordering before day 345; the 26 L/h burn and the 4,920,000 c used-purchase NAV shortfall are material. Neither a fixed-seed 365-day run nor a generic reference profitability statement can establish this entity is profitable.

## Stage verdict

**Not verifiable (source-only)** — the machinery asset is included in scoring and invariants and persists across ticks and year boundaries, but no fixed-seed 365-day dispatcher run was executed to prove terminal-state repeatability or profitability.
