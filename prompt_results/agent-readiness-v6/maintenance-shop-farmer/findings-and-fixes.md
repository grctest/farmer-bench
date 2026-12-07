# Findings and fixes — maintenance-shop farmer

Ranked Critical / High / Medium / Low. All findings are **source-verified**.

---

## MSH-01 — Shop bay-hours upgrade is free

- **Severity:** High (economically exploitable)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#upgradeShopBayHours`
  (`src/farmbench/engine/shop.ts:115-132`); exposed by
  `src/farmbench/tools/registry/shop.ts:102-112`.
- **Why:** `manage_shop action=upgrade hours=48` raises `bayHours` from the default 16 to
  the 64 cap and returns `costCents: 0` without posting any ledger entry. Bay hours are
  the throughput limit on open repair jobs (4 h each, `shop.ts:305-311`), so the agent
  quadruples shop throughput for free. This is a priced-capacity bypass, not a display
  bug.
- **Exact fix:** give `upgradeShopBayHours` a published per-hour capital cost (and owner
  hours/labour), post it through `pay(...)` like parts, gate on cash, and persist the
  upgrade as a capital asset rather than a bare `bayHours` number. Alternatively, remove
  the `upgrade` action from `manage_shop`.
- **Positive regression:** upgrading 8 bay hours debits `repairs`/`cash` by
  `8 × cost` and raises `bayHours` by exactly 8.
- **Negative regression:** with insufficient cash the upgrade returns
  `INSUFFICIENT_FUNDS` and `bayHours` is unchanged; a request beyond 64 returns
  `VALIDATION_ERROR`.

---

## MSH-02 — One arrival stamp gates a merged parts line

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#orderParts`
  (`src/farmbench/engine/shop.ts:186-202`); consumed by
  `src/farmbench/engine/shop.ts#onHandParts` (`:214-221`).
- **Why:** a parts line stores one `arrivesDay`/`arrivesYearIndex` for its whole
  `quantity`. On a repeat order the code keeps the old stamp
  (`arrivesDay: line.arrivesDay ?? arrival.day`). If the line is on-hand
  (`arrivesDay: null`), ordering more makes the already on-hand units unavailable until
  the new lead time passes. If the line is in transit, the newly ordered units become
  available at the older (earlier) ETA. Either way the on-hand gate disagrees with what
  was paid for.
- **Exact fix:** model parts as batches (`{quantity, arrivesDay, arrivesYearIndex}[]`) and
  sum on-hand across batches, or split an on-hand line from a newly ordered line instead
  of merging. Keep FIFO consumption in `openRepairJob`.
- **Positive regression:** with 2 bearings on hand, ordering 3 more leaves 2 usable now
  and 3 usable after the 5-day lead time.
- **Negative regression:** an order with no prior line still arrives after exactly
  `leadDays`.

---

## MSH-03 — No per-machine open-job guard; completion clears out-of-service early

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob`
  (`src/farmbench/engine/shop.ts:289-404`), `src/farmbench/engine/shop.ts#completeRepairJob`
  (`:407-447`).
- **Why:** `openRepairJob` only checks the global `MAX_REPAIR_JOBS` and bay hours; it never
  checks whether the machine already has an open job. A second `open` charges another
  quote and consumes another part. `completeRepairJob` then maps over machines and sets
  `outOfService: false` for the job's machine regardless of other open jobs, so the
  machine returns to service while a paid job is unfinished.
- **Exact fix:** refuse `open` when `shop.jobs.some(j => !j.complete && j.machineId ===
  machineId)` with a specific code (e.g. `JOB_ALREADY_OPEN`). In `completeRepairJob`, keep
  `outOfService: true` and the remaining `readyTick` if another incomplete job exists for
  that machine.
- **Positive regression:** opening a second job for the same machine is refused and no
  cash/part moves.
- **Negative regression:** after completing the only job the machine is in service with
  the repaired condition.

---

## MSH-04 — Custom-hire cover completion clears out-of-service with zero condition gain

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#bookCustomHireReplacement`
  (`src/farmbench/engine/shop.ts:726-797`) and `#completeRepairJob` (`:423-438`).
- **Why:** a custom-hire record is stored as a `RepairJobRecord` with `conditionGain: 0`
  and `labourHours: 0`. Completing it through the same `complete` action calls
  `repairMachine(machine, 0, 0)` and sets `outOfService: false`/`readyTick: 0`. The
  machine is returned to service without the underlying repair being done, so the
  replacement window can be used to skip a paid repair.
- **Exact fix:** tag replacement records (`kind: 'replacement'`) and make
  `completeRepairJob` for that kind only clear the replacement stamp and re-evaluate the
  machine's real `outOfService`/`readyTick`; never apply a repair. Alternatively exclude
  them from `complete` and close them on the Night pass when the window ends.
- **Positive regression:** completing a replacement window leaves a machine with an
  unfinished repair still out of service.
- **Negative regression:** a normal repair job still restores condition and service.

---

## MSH-05 — Infrastructure maintenance-due ignores the year index

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#maintenanceDue`
  (`src/farmbench/engine/shop.ts:273-284`).
- **Why:** `overdue: asset.dueDay < state.clock.day` compares only the day-of-year. On day
  10 of year 2, an inspection due day 300 is reported overdue (300 < 10 is false, but due
  day 5 of year 1 is), and a due day late in the year is never overdue in a later year.
  The shop alert and the `dueDate` field inherit the wrong answer.
- **Exact fix:** store/compare an absolute due ordinal
  (`dueYearIndex * 365 + dueDay` against `clock.yearIndex * 365 + clock.day`), or if
  inspections recur annually, compare within the year and roll the due date.
- **Positive regression:** an inspection due day 300 is not overdue on day 10; it is
  overdue on day 301.
- **Negative regression:** same-year comparisons are unchanged.

---

## MSH-06 — Zero-gain service still consumes bay hours and grounds the machine

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob`
  (`src/farmbench/engine/shop.ts:315-331`).
- **Why:** a machine at condition 100 yields `appliedGain = 0` and `quoteCents = 0`, but
  the job still books 4 bay hours, consumes a part and sets `outOfService: true` until the
  downtime window ends. The agent pays downtime and a part for no condition gain.
- **Exact fix:** when `appliedGain === 0` and the job is a pure repair, refuse with a
  specific code (e.g. `NO_REPAIR_NEEDED`) or treat it as a service that resets the hour
  clock without consuming a part; do not ground the machine for zero gain.
- **Positive regression:** a 100-condition machine with a fresh service clock is refused
  and no bay hours or parts are consumed.
- **Negative regression:** a worn machine still opens and completes normally.
