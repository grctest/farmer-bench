# Stages 9-12: effectiveness, failure modes, observation, economics

Covers section-3 stages 9-12 for the `milker` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | `manage_livestock collect` | livestock entry | `collectLivestock` | milk units, SCC, tank litres, parlor session/liner hours, cow milk data | parlor reserve | herd and machine fields, inventory lot | ticket + block reasons | milk lot value; wages | `registry-livestock.ts:1172-1930` | source-verified |
| 9 | bulk-tank tick | passive | `dairyTankTick`, `tankDumpShare` | temperature rise/recovery, dump | Night | `herd.tankTempC` | `bulkTankObservation` | dumped milk loss | `dairy-operations.ts:205-245`, `:515-601` | source-verified |
| 10 | missed milking / high SCC / mastitis / withdrawal / failed review | collect and Night | gates above | dump/block, withhold | Night | herd + worker seams | specific codes | no revenue minted | `registry-livestock.ts:1666-1703`, `dairy-operations.ts:643-697` | source-verified |
| 11 | dairy observation | observe entry | `buildObservation` | none | reads state | n/a | milkings due/done/missed, tank temp, SCC, withdrawal ticks, qualified crew, enabling tool | n/a | `observe-views.ts:3650-3674`, `observe.ts:1215-1231` | source-verified |
| 12 | scoring/invariants | runner / Night | `scoreFarmRun`, `assertStateInvariants` | NAV/scoring | Night and year boundary | ledger, herds, labour | score report | assets and liabilities | `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | source-verified (path); runtime not probed |

## Trace notes

- **Milking reaches real state.** Collect moves milk into a lot, updates `milkingsToday`,
  `lastMilkingOrdinal`, cow `scc`/fat/protein/`milkLbDay`, parlor session cows and liner hours, and
  bulk-tank occupancy (`registry-livestock.ts:1831-1886`). Bulk-tank temperature is simulated each
  tick and warm milk is dumped (`dairy-operations.ts:205-245`, `:499-601`).
- **Quality changes price.** Grade/component multiplier from persisted SCC and fat/protein feeds
  settlement (`dairy-operations.ts:608-637`, `registry-livestock.ts:1893-1903`); overdue parlor
  calibration applies a further 0.9 cut (`:1716-1722`).
- **Failure modes are specific and non-destructive.** A blocked milking only stamps
  `milkingQueued` and returns a code (`SPECIALTY_REQUIRED`, `WORKER_UNAVAILABLE`, `PARLOR_BUSY`,
  `MILK_HOLD`, `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`) with an enabling tool; no
  hours or yield are fabricated on the rejection path (`registry-livestock.ts:1158-1169`,
  `:1666-1703`). One defect: `assign_task kind=milking` can be booked without the specialty and
  performs no milking (MK-01/MK-02).
- **Observation discloses the looming gate.** The dairy view reports milkings due/done/missed,
  tank temperature, SCC, withdrawal ticks, qualified crew count and the next enabling tool
  (`observe-views.ts:3650-3674`).
- **Economics.** Milk revenue and quality deductions are source-verified as a path; worker wages
  come from the underlying band. No 365-day run was performed, so milker profitability is **not
  established**.

## Stage verdicts

- Stage 9: **Fully functional** (source-verified herd/milk/machine effects).
- Stage 10: **Partially functional** (real gates, but the chore path is a dead/inconsistent milking kind).
- Stage 11: **Fully functional** (source-verified disclosure).
- Stage 12: **Not verifiable** for economics; durability paths are source-present.
