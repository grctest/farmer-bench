# 11. Failure modes and recovery

## Scope

Enumerate underpowered tractor, no-till refusal, wet or frozen field, missing
operator, grounded or broken cultivator, failed cold start, rejected repair
and failed auction. Check each rejection code is specific and non-destructive,
that `buildObservation` discloses the next enabling tool, that a retry rebinds
tractor and field without double-charging fuel or double-tilling, and that no
rejected order changes soil, weeds or cash.

## Verdict

**Fully functional** — every enumerated failure returns a specific code with a
named enabling tool and no side effect; retries rebind cleanly.

## Evidence matrix

| Failure | Specific code | Non-destructive? | Enabling tool disclosed | Recover / retry path | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Underpowered tractor (< 150 hp) | `IMPLEMENT_INCOMPATIBLE` (reason names 150 hp) | yes — input state returned | `configure_machine` / `buy_machine` | bind `row_crop_tractor_150`; retry; no fuel or field write before activation | `checkMachineConfigure` `src/farmbench/engine/machinery.ts:894-960`; `machineCapabilityVerdict` `:143-720` | `source-verified`; committed test FC-01 |
| Unattached / lone cultivator | `IMPLEMENT_INCOMPATIBLE` ("till requires a mounted implement on a tractor with enough horsepower") | yes | `configure_machine` | attach the cultivator to a 150 hp tractor | `machine-capability.ts:608-640` | `source-verified` |
| No-till field | `TILLAGE_SYSTEM_CONFLICT` (tillageSystem + reason) | yes — no order appended | `set_tillage_system` (notice map) | change tillage system or pick another field; the order is never created | `registry-work-orders.ts:991-1001`; `observe-alerts.ts:5573` | `source-verified` |
| Wet field | `WORK_ORDER_PAUSED` (`field not trafficable`) | yes — pause before advancing, no hours/fuel/wear | `advance_one_day` / `manage_work_windows` | wait for moisture to fall below 0.85 / 0.75 (or force with `trafficOverride`) | `scheduler/index.ts:978-1010`; `soil.ts:404-471` | `source-verified` |
| Frozen field | `WORK_ORDER_PAUSED` (`frozen_ground`) | yes — order excluded from wear/burn | `advance_one_day` | wait for thaw; a running tractor is not enough | `machinery-system.ts:285-330`, `:584-598` | `source-verified` |
| Missing operator | `NO_OPERATOR` (unknown id) / `VALIDATION_ERROR` (blank) | yes | `manage_workforce` | supply an employed operator or `W-owner` | `registry-work-order-activation.ts:223-265`, `:358-380` | `source-verified` |
| Owner over hours / exhausted | `OWNER_HOURS_EXCEEDED` / `OPERATOR_EXHAUSTED` | yes | `end_day` / `rest_worker` | end the day or rest the hand | `registry-work-order-activation.ts:378-440` | `source-verified` |
| Grounded / broken cultivator | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`, condition) | yes | `repair_machine` | repair; the captured paused order resumes | `machine-capability.ts:196-207`; `observe-alerts.ts:5583` | `source-verified` |
| Service overdue | `DUE_SERVICE` | yes | `schedule_maintenance` | book maintenance; `runScheduledMaintenance` charges at Night | `machine-capability.ts:238-247` | `source-verified` |
| Failed cold start | `COLD_START_REFUSED` ("summer diesel cannot start a cold machine", temperatureC) | yes | `refuel` | refuel with `grade: 'winter'` | `machine-capability.ts:245-266`; `machinery.ts:1664-1672` | `source-verified` |
| Fuel at reserve | `FUEL_EMPTY` (fuelTankL, reserveL 5) | yes | `refuel` | refuel the tractor | `machine-capability.ts:270-286` | `source-verified` |
| Laid-up machine | `MACHINE_LAID_UP` (layUpYearIndex) | yes | `unlay_machine` | unlay or wait for the next season | `machine-capability.ts:176-196` | `source-verified` |
| Rejected repair (low skill) | `INSUFFICIENT_SKILL` (workerId, skill) | yes — state returned unchanged | `manage_workforce` / `train_worker` | assign a hand with skill ≥ 0.5 or use the owner | `machinery-repair.ts:150-180` | `source-verified`; committed test FC-10 |
| Rejected repair (other) | `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION`, `ALREADY_SETTLED` | yes | `buy_input` / `borrow_operating_line` / wait for `readyTick` | buy spare parts / finance / wait; no double post on replay | `machinery-repair.ts:250-420` | `source-verified` |
| Failed auction | reserve failure → status `not_sold`, 7,500¢ once, `NEEDS_RELIST` | one charge only, machine retained | `relist_machine_auction` | relist (7,500¢) or direct `sell_machine` | `machinery-auction.ts:252-560`; `observe-alerts.ts` (`NEEDS_RELIST`) | `source-verified` |
| Unknown machine / work order | `UNKNOWN_MACHINE`, `UNKNOWN_ID` | yes | — | correct the id | tool handlers | `source-verified` |

## Trace

1. Every gate runs before any write. `activate_work_order` builds its refusal
   list first and returns `{ state, code, data }` with the original state for
   `MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP`, `DUE_SERVICE`,
   `COLD_START_REFUSED`, `FUEL_EMPTY`, `IMPLEMENT_INCOMPATIBLE`,
   `NO_OPERATOR`, `OWNER_HOURS_EXCEEDED`, etc.
2. `buildObservation` maps every alert/notice code to a next enabling tool
   (`NOTICE_TOOL_BY_CODE` in `observe-alerts.ts:5568-5640`), and the capability
   verdict/tool responses carry `enablingTool` fields directly.
3. Retrying: re-activated active/reserved/queued orders return
   `{ alreadyScheduled: true }` and do not re-stamp switch hours or re-bind.
   Fuel is only posted for hours the scheduler actually progresses, so a
   paused-then-resumed order burns only the workit performed. A completed
   `till` order transitions to `complete` once and the completion branch is
   not re-entered, so a field is not double-tilled by a retry.
4. Rejected orders never change `fields`, `weedSeedbank`, `machinery` or
   `finance` (all refusal paths return the input state object).

## Gaps

None for this stage. (One advisory: some `enablingTool` values live only in
the notice-code map rather than the refusal `data` — e.g.
`TILLAGE_SYSTEM_CONFLICT` relies on `NOTICE_TOOL_BY_CODE`; this is still
disclosed through `buildObservation`.)

## Evidence classes

- `source-verified`: all refusal codes, gates, enabling tools, retry paths.
- `committed-artifact`: FC-01, FC-10.
- `runtime-probed`: none.

