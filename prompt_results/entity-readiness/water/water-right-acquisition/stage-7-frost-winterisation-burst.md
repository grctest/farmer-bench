# Stage 7 — Frost, winterisation and burst pipe

Scope: the frost/winterisation/burst constants and helpers must be live, dated and
recoverable, not advisory text.

## Evidence matrix

| Check | Exact source | Live caller | Evidence | Pass |
|---|---|---|---|---|
| `WINTERISATION_DEADLINE_DAY = 280` | `water-rights.ts` line 1032 | `winterisationStatus`; `get_winterisation_status`; alerts | source-verified | yes |
| `winterisationStatus` | line 1062: winterised only when `yearIndex` matches and `winterisedDay ≤ day`; `overdue = !winterised && day > 280` | `advanceWaterOpsNight` guards, `observe-alerts`, `get_water_status`, `get_winterisation_status`, `water-operations` | source-verified | yes |
| `applyWinteriseCompletion` | line 1232 | `crop-completion.ts:1778`, `registry-work-orders.ts:2756` (direct path) | source-verified | yes |
| `frostPlantingGate` | line 1322: severe `effectiveForecast ≤ 0` → `0.65`, else `0.3` | `registry-work-order-planting.ts:199`, `observe-views.ts:8730/8775` | source-verified | yes |
| `frostProtectionOutcome` | line 1428: 18,000c; lift 0.35 if tMin ≤ 0 else 0.2 | `water-operations.ts#advanceWaterOpsNight` (line 513) | source-verified | yes |
| `burstPipeOutcome` | line 1093: failed iff `!winterised && overdue && coldSnap`; 65,000c; `burstUntilDay = absDay + 21` | `agronomy-field-weather.ts` Night; `repair_burst_pipe`; `agronomy-charges.ts` | source-verified | yes |
| `BURST_PIPE_REPAIR_COST_CENTS = 65_000` | line 1041 | above | source-verified | yes |
| `BURST_REPAIR_WINDOW_DAYS = 21` | line 1044 | above | source-verified | yes |
| `pipeBurstIrrigationGate` / `applyBurstFromField` | lines 1179 / 1190; shared by feasibility and settlement | `checkIrrigationFeasibility` (line 732), `applyIrrigateCompletion` (line 1747) | source-verified | yes |
| `applyBurstToField` / `clearBurstFromField` | lines 1125 / 1153 | `agronomy.ts:2391` (stamp + `burstCostPosted`), `repair_burst_pipe` | source-verified | yes |
| `repair_burst_pipe` tool | `tools/registry/infrastructure.ts` line 689 (59.98, `M/A/E`) | — | source-verified | yes |
| Night billing once | `agronomy-charges.ts#settleAgronomyCharges` uses `postOnceKeyedLedgerEntry` with `burstIrrigationRepairOnceKey` | `agronomy.ts` Night | source-verified | yes |
| No double charge | `burstCostPosted` flag + `clearBurstFromField` strips it | `repair_burst_pipe` returns `chargePosted:false` if already posted | source-verified | yes |
| Guard-expiry predicate shared | `frostGuardActiveOn` (line 2102) | `advanceWaterOpsNight`, `water-operations` status, `observe-views` | source-verified | yes |

## Full trace

- **Exposed:** `winterise_irrigation` (field-work.ts 471, order 15.15, `M/A/E`);
  `manage_water_ops` action `winterise|frost|pivot` (water-operations.ts 105.1);
  `get_winterisation_status` (infrastructure.ts 59.97, `*`);
  `repair_burst_pipe` (59.98, `M/A/E`).
- **Reachable:** no prerequisite; `createWinteriseIrrigationWorkOrder` refuses fields with
  no irrigation system (`NO_IRRIGATION_SYSTEM`), and `hasIrrigationSystem` requires a
  water right/well or a tracked pivot (so a dryland field is not exposed to the burst
  liability).
- **Executed:** `createWinteriseIrrigationWorkOrder` stamps `winterisedYearIndex`/`Day`
  (direct path) and posts a single 6,000c `utilities`/`cash` entry; it refuses a second
  call (`ALREADY_WINTERISED` / `ALREADY_BOOKED`) and on insufficient funds
  (`INSUFFICIENT_FUNDS` → `borrow_operating_line`).
- **Effective:** at Night, `agronomy-field-weather.ts` calls `winterisationStatus` and
  `burstPipeOutcome`; on failure it pushes a `BurstRepairRecord` and a `BURST_PIPE`
  notice, `agronomy.ts` stamps `burstUntilDay` + `burstCostPosted`, and
  `settleAgronomyCharges` posts 65,000c to `repairs` once per field-year.
- **Observable/recoverable:** `get_winterisation_status` lists `winterised`, `overdue`,
  `daysUntil`, `burstActive`, `burstUntilDay`, cost and the right `enablingTool`;
  `observe-alerts.ts` raises a `winterisation:<field>` alert from 14 days before day 280
  quoting the repair bill; `get_water_status.fields[]` exposes `winterisation`, `burst`,
  `burstUntilDay`, `repairDeadline`.
- **Settled/durable:** stamps persist across ticks; `repair_burst_pipe` clears both stamp
  and cost marker; a burst gate blocks irrigation in both feasibility and settlement with
  `PIPE_BURST_ACTIVE` → `repair_burst_pipe`.
- **Repeatable/economical:** winterisation 6,000c < burst 65,000c + 21 days out of service;
  repeat call is refused; second repair is free (cannot mint a second charge).

## Observation

- `advanceWaterOpsNight` resolves due frost arms with the seeded/target-day weather and
  never overwrites a stronger previous-night guard (`frostGuardActiveOn` guard in the
  `activeGuards` map).

## Outcome

All frost/winterisation/burst helpers are live, dated, gated and recoverable.
Source-verified; runtime not re-probed.
