# Gate 6 - Observable and actionable

**Verdict: Pass with minor gaps.** Tank temperature, dump share, cooler state, SCC/mastitis welfare issues, withdrawal and milk-hold status are disclosed before the load is lost, each with an enabling tool. The HPAI hold is disclosed only as remaining ticks, and its duration is wrong (finding M-01).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_herd_status`, `get_herd_health_status`, `manage_dairy action=get_dairy_status`, `manage_livestock action=reserves` |
| Registration/availability predicate | Dairy herd; full observability |
| Handler | `buildObservation`, `HerdObservation`, `get_dairy_status` (`animal-care.ts:2263-2320`) |
| Engine mutation | Read-only |
| Scheduler/Night caller | Notices pushed by the tick; alerts at read time |
| Persisted state | `notices`, `tankTempC`, `cooler`, `scc`, `mastitis`, `treatments`, `milkHoldUntilTick`, `antibioticScreenPositive` |
| Observation/alert | `tankTempC`, `dumpShare`, `coolerWorking`, `coolerCapacityCPerTick`, welfare `high SCC`/`mastitis`, `withdrawal`; `WARM_TANK`/`COOLER_FAILURE`; `get_dairy_status` publishes tank temp, installed and required capacity, dump share, bound machine, hold ticks, screen, milkings, SCC, mastitis, withdrawal ticks, parlor qualification |
| Recovery action | Named in `get_dairy_status` fields and `manage_dairy` description |
| Buyer/disposal gate | Same state echoed by sale refusals |
| Ledger/NAV settlement | Not applicable |
| Exact source symbol | `tankDumpNotice` (`dairy-operations.ts:700`), `bulkTankObservation` (`:515`), `milkHoldStatus` (`livestock-reportable.ts:176`) |
| Evidence class | source-verified |

## Earliest disclosure

| Hazard | Disclosure | Enabling tool | Resolves? |
|---|---|---|---|
| Warm tank | `tankTempC`/`dumpShare` plus `WARM_TANK`/`COOLER_FAILURE` | `manage_dairy service_cooler/cool_tank` | Yes |
| Undersized cooler | `get_dairy_status.requiredCapacityCPerTick` vs installed | `service_cooler` | Yes |
| Rising SCC / mastitis | welfare issues `high SCC`, `mastitis`; `scc`/`mastitis` in status | `treat_mastitis`, `run_herd_diagnostic` | Yes |
| Positive screen | `antibioticScreenPositive` in status and refusal | `milk_screen` (record), treatment/discard | Depends |
| Milk hold | `milkHoldStatus` remaining ticks in status; `MILK_HOLD` refusal | `standstill_status` | Time |
| Missed milkings | `missedMilkings`/`milkingsToday` in status | `collect`, `end_day` | Yes |
| Overdue dry-off | `DRY_OFF` notice; `lactationDay` in status | `dry_off` | Yes |

## Gaps

- The milk-hold readout exposes remaining ticks, not days, and the hold length is computed as `milkHoldDays` ticks rather than `milkHoldDays * 4` (M-01).
- There is no pre-dump alert that names the spoilage share at the current hours-uncollected; the `dumpShare` is the only tank signal.
