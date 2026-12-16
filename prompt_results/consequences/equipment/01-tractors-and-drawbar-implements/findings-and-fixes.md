# Findings and fixes - tractors and drawbar implements

## Resolved since prior audit

None. No prior equipment audit exists (`prompt_results/consequences/equipment/`
was empty before this pass).

## Open findings

### F-01-01 - Medium - Lay-up cover leaks into the next crop year while capacity is year-scoped

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`
  (sets `layUpThroughYearIndex: clock.yearIndex + 1`),
  `#layUpProtectionActive` (`layUpThroughYearIndex >= yearIndex`),
  `src/farmbench/engine/machinery.ts#machineLaidUpForYear`
  (`layUpYearIndex === yearIndex`).
- Caller chain: Night pass `createMachinerySystem` -> `applyMachineLayUp` ->
  `applyMachineColdExposure#layUpCoverActive`; capacity reads
  `scheduler/capacity.ts#capacityResourcesForState` and
  `machineCapabilityVerdict` use `machineLaidUpForYear`.
- Before/after: year N: machine `laidUp=true`, `layUpYearIndex=N`,
  `layUpThroughYearIndex=N+1`, 8,500c posted. Year N+1: `machineLaidUpForYear`
  false (machine is schedulable) but `layUpProtectionActive` true (no cold loss,
  no second 8,500c prep). Shed occupancy still counts the unit.
- Ledger/NAV effect: one prep charge covers two winters; NAV of the protected
  machine is not written down in the second winter.
- Fix: make the protection window exactly the stamp year in
  `layUpProtectionActive`, or count through-year laid-up machines in
  `machineLaidUpForYear`/capacity. Keep one predicate shared by both reads.
- Regressions:
  - Negative: lay up in year N, advance to year N+1 freezing night, assert
    8,500c is posted again (or the machine is counted as laid up) and cover is
    not free.
  - Positive: lay up, stay inside year N, assert no second charge and no cold
    loss; `unlay_machine` returns the slot.

### F-01-02 - Medium - Explicit lay-up intent is unreachable in the Night pass

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`
  (`const automatic = true`).
- Caller chain: Night -> `applyMachineLayUp`. Because `automatic` is a literal
  `true`, the `layUpRequested` branch and its `NOT_REQUESTED` notice can never
  run; `layUpRequested` is only cleared when a machine is actually laid up.
- Before/after: a machine with `layUpRequested=true` is treated identically to
  every idle machine; the notice branch is dead.
- Ledger/NAV effect: none directly, but the player cannot distinguish a
  requested lay-up from the automatic one, and the dead branch hides that.
- Fix: derive `automatic` from state (e.g. `!machines.some(m => m.layUpRequested)`)
  or delete the unreachable branch and its notice.
- Regressions:
  - Negative: with `layUpRequested=false`, assert automatic lay-up still runs
    in freezing season.
  - Positive: with `layUpRequested=true` and no shed, assert the explicit
    `NOT_REQUESTED`/`NO_COVERED_SHED` feedback (not silence).

### F-01-03 - Low - Cold exposure is charged to machines already out of service

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- Caller chain: Night -> `applyMachineColdExposure`. The loop does not skip
  `machine.outOfService === true`, so a machine waiting on the repair queue
  keeps losing condition each freezing night until it is laid up.
- Before/after: condition drops each freezing night even while grounded/shop-held.
- Ledger/NAV effect: extra resale write-down without a repair.
- Fix: skip machines with `outOfService === true` (they are indoors in the shop)
  or document that the yard repair queue is exposed.
- Regressions:
  - Negative: out-of-service machine on a freezing night loses condition.
  - Positive: same machine after the fix keeps condition and still clears
    `coldStartRiskPct` when the freeze ends.

### F-01-04 - Low - `FUEL_RESERVE_LOW` notice id is not day-stamped

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices`
  (`NOTICE-${FUEL_RESERVE_LOW_ALERT_CODE}-${machineId}`).
- Caller chain: fuel draw -> `lowReserve` set -> notice. Because the id has no
  day, the second dry-down after a refuel is suppressed by `addNoticeOnce`.
- Before/after: one notice per machine per run.
- Fix: append `clock.yearIndex`/`clock.day`.
- Regressions: Negative: refuel, draw down again, expect a second notice.
  Positive: same-day retry still dedupes.
