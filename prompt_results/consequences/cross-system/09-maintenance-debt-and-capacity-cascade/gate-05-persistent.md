# Gate 5 — Persistent

Hours, condition, debt, repair jobs, contamination and capacity loss survive documented ticks, phases and crop years. Evidence class: **source-verified**; the 730-day replay is **not re-probed**.

| State | Stored on | Year-365 behaviour | Reader in the new year |
|---|---|---|---|
| `condition`, `engineHours`, `odometerKm`, `mudWorkHours` | machine | no reset path found | capability, resale, shop |
| `lastServiceEngineHours`, `odometerKm` | machine | reset only by a paid service | `machineHoursUntilService`, `machineServiceOverdue` |
| `outOfService`, `readyTick`, `repairTimeDays`, `workshopJobId` | machine | `readyTick` is an absolute tick; `completeReadyRepairs` clears once | capability, shop alerts |
| `repairResumeWorkOrderIds` | machine | cleared in the same write that resumes | resume pass |
| `parts` lines with `arrivesYearIndex/Day` | shop | absolute day comparison in `onHandParts` | shop |
| shop `jobs[]` with `readyYearIndex/Day`, `complete` | shop | absolute day comparison | `completeRepairJob` |
| `laidUp`, `layUpYearIndex` | machine | year-scoped by design: a new year ends the lay-up | `machineLaidUpForYear` |
| `maintenanceScheduled` | machine | cleared by the Night service | `runScheduledMaintenance` |
| `winterDiesel`, `winterExposureEligible`, `coldStartRiskPct` | machine | no year-reset path found | cold-start gate |
| `maintenanceScheduled`, `maintenanceDue` infrastructure due day | machine / infrastructure | dated absolute | shop maintenance |
| Deferred upkeep markers `upkeep_accrual_total:<year>` | programs funds | per-year key; prior-year total retained in the ledger | `applyUpkeepDeferredAccrual` |
| `bankruptcyReason` counters (`insolventDays`, `negativeCashDays`, defaulted loan) | finance | persist | terminal gate |

Only two year-scoped resets are intentional: lay-up ends with the year (`layUpYearIndex`), and the upkeep accrual cap is per crop year while its ledger postings remain. Neither erases wear, hours, repair history or debt already posted.

## Year-boundary case M-YEAR

Baseline: a machine at condition 35, 300 engine hours, odometer 420 km, an open shop job, a parts line arriving in January, and a year of deferred-upkeep postings. Trigger: `end_day` across day 365. Immediate effect: `yearIndex` increments; no machine field is rewritten. Delayed effect: the laid-up unit becomes eligible again; the service clock keeps running. Persistence: all fields above remain. Recovery: `repair_machine` / `completeRepairJob` on the same ids. Settlement: `computeNav` reads the same resale basis. Capacity: `capacityResourcesForState` re-derives from the same fleet. Verdict: pass.

## Verdict

Gate 5 passes on source evidence.
