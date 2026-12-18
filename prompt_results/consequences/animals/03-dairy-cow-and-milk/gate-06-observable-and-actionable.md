# Gate 6 - Observable and actionable

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

## Trace tuple

- **Public tool/action and schema**: `get_observation`, `get_herd_status`, `manage_dairy action=get_dairy_status`,
  `get_herd_health_status`, `get_food_safety_status`.
- **Registration/availability predicate**: herd read tools run in every phase; `manage_dairy` in `M/A/E`.
- **Handler**: `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`, `observe-views.ts#herdDetailView`.
- **Engine mutation**: none (read-only projection).
- **Scheduler/Night caller**: the Night tick writes the states these reads project.
- **Persisted state**: all dairy fields in gate 1.
- **Observation/alert**: see the table.
- **Recovery action**: named per row.
- **Buyer/disposal gate**: the same reads name the sale gate's enabling tool.
- **Ledger/NAV settlement**: not applicable to reads; NAV is separate.
- **Exact source symbol**: `bulkTankObservation`, `tankDumpNotice`, `milkHoldStatus`,
  `herdHealthAlerts`, `dueHealthTasks`, `careStatus`, `parlourCrew`.
- **Evidence class**: source-verified.

## Earliest actionable disclosure

| Cause | Earliest read/alert | Enabling tool | Before the load is lost? |
|---|---|---|---|
| Tank warming | `enterpriseAlerts` warm-tank alert at `tankTempC > 3` (high) | `manage_dairy action=cool_tank` | Yes: fires well before the `4 C` block and `9 C` dump; `get_dairy_status` adds `requiredCapacityCPerTick` vs installed capacity and `holdsTarget` |
| Cooler failure / dump | `tankDumpNotice` -> `WARM_TANK`/`COOLER_FAILURE` alert and Night notice | `manage_dairy` | Yes for the first partial shares; at share 1 the Night already posted the dump |
| Missed milking | `parlourCrew.milkingsMissed` and `get_dairy_status.missedMilkings`; `productUnits` in the herd read | `manage_livestock action=collect` | Data only: no alert row names a missed session |
| Rising SCC / mastitis | `welfare.sccScore`, `parlourCrew.scc`/`mastitisCases`, `get_dairy_status.scc`/`mastitis` | `manage_dairy action=treat_mastitis` | Data only: no alert before the sale/collect refusal |
| Milk hold (HPAI) | `HerdObservation.milkHold` and `get_dairy_status.milkHoldActive/UntilTick/RemainingTicks`; refusal data names `standstill_status` | `manage_livestock action=standstill_status` | Data only: no alert row for an active hold |
| Positive antibiotic screen | `get_dairy_status.antibioticScreenPositive`; collect/sale refusal names `manage_livestock action=milk_screen` | `milk_screen` | Only at the refusal |
| Withdrawal | `HerdObservation.withdrawal`/`withdrawalClocks` (blocking treatment and days), collect/sale refusal with `withdrawalCause` | `manage_livestock action=treat` / `inspect` | Yes, the countdown is published |
| Dry-off due | `enterpriseAlerts` dry-off alert at `dairyDryOffDue` | `manage_livestock` | Yes |
| Care overdue | `CARE_OVERDUE` notice and `careStatus.reasons` (`bedding`, `pen_cleaning_due`, ...) | `manage_livestock` | Yes |

## Verdict

Cold-chain and dry-off are observable and actionable before loss, and the herd detail carries a
rich dairy projection (`milkHold`, tank bands, dump share, welfare SCC score). Missed milkings,
SCC/mastitis and milk holds are readable but not alerted, so an agent only learns of them by
polling detail or by a refusal. No `milk` component readout ever appears because no writer stamps
`componentTestYearIndex/Day`.

Result: **PARTIAL**.
