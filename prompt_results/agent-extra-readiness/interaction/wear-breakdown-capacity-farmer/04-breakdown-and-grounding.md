# Stage 4 — Breakdown and grounding

**Question.** Do `rollBreakdown`/`machineGrounded` actually remove a slot (not just
set a flag), and do paused orders resume on repair?

**Docs consulted.** `lat.md/machinery-labor.md#Machinery wear`
("rollBreakdown model failures"; "machineGrounded ... gate availability";
"machineWorkRateFactor returns 0 below GROUNDED_CONDITION"),
`lat.md/scheduler.md#Carry-over and resume`,
`lat.md/tools.md#Observations` ("a `paused_operator` order with reason
`machine breakdown` surfaces an alert naming both `repair_machine` and
`activate_work_order`"), `lat.md/scheduler.md#Capacity`.

## What works (source-verified)

- `src/farmbench/engine/machinery.ts#rollBreakdown` (lines 446–463) is a
  seed-addressed draw on the `machinery` stream keyed by
  `rngPhaseCoordinate(yearIndex, phase, 'machine', machineId)`. Layering helpers
  `breakdownHazard` (301) and `machineBreakdownProbability` (317) cap the total at
  0.6. **Live callers:** `machinery-system.ts#createMachinerySystem#run` (line 476)
  and `tools/registry/livestock.ts` (line 1844, parlor). Not advisory-only.
- On a failure the Night pass (`machinery-system.ts`, lines 484–509) stamps
  `outOfService: true`, `readyTick: readyTickAfterDays(clock.ticks,
  repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, and a
  `workshopJobId`, using `machineRepairQuote` as the single quote authority. A
  tillage implement has its own `tillageImplementBreakageHazard` roll (line 453–475).
- Orders bound to a broken or grounded unit are paused as `paused_operator` with
  reason `machine breakdown` / `machine grounded — service required` /
  `frozen_ground` (lines 531–570), and once-keyed notices `MACHINE_GROUNDED`,
  `IMPLEMENT_STRUCTURAL_BREAK` and `FROZEN_GROUND` are emitted (lines 626–662).
- `machineGrounded` (`machinery.ts#machineGrounded`, lines 722–724) is a pure
  condition<40 predicate; the Night pass pauses ground-bound orders (lines 335–343,
  541–552) and emits `MACHINE_GROUNDED`, naming `repair_machine`/`schedule_maintenance`.
  **Slot removal is real:** `capacity.ts#groundedMachineCountForState` (lines 147–152)
  is subtracted in `capacityResourcesForState` (line 380, 393), and dispatch rejects
  grounded machines in `scheduler/machine-capability.ts` (line 185, 220, 641) and
  `scheduler/index.ts` (lines 1816, 1894, 2243). A grounded/broken machine therefore
  contributes no schedulable slot, rather than only setting a flag.
- **Resume on repair is live:** `machinery-system.ts#completeReadyRepairs` (lines
  1049–1120) runs every tick (called at line 269), clears `outOfService` at
  `readyTick`, and resumes exactly the persisted `repairResumeWorkOrderIds`
  collected by `machinery.ts#pausedWorkOrderIdsForMachine` (live caller
  `tools/registry/machinery-repair.ts#repair_machine` line 303). Additionally
  `scheduler/index.ts` "Repaired-machine recovery" (lines 1868–1909) resumes
  `paused_operator` orders whose `pausedReason === 'machine breakdown'` once the
  machine is serviceable, which covers shop-job repairs that do not persist the
  resume list. This is the documented fallback.

## What is broken or missing for the agent

- **F1 (High) — a breakdown posts no finance cost.** The failure branch
  (`machinery-system.ts`, lines 484–509) mutates machine state and pauses orders but
  posts **no** ledger entry. A codebase-wide search found no
  `breakdownCost`/`settleBreakdown` helper; the only `losses`/`repairs` postings in
  `machinery-system.ts` are fire loss (1779), pivot fire (1949), fire cleanup (2121),
  lay-up (2501) and scheduled maintenance (2769). An unrepaired broken machine is a
  free dead asset; its cost reaches the journal only if the agent chooses to pay for
  `repair_machine` or `manage_shop`, or if a scheduled service happens to be due
  (`runScheduledMaintenance`, 2680–2795, which skips `outOfService` units). This is
  the suspected "advisory seam" in the prompt, and it is still live.
- **F2 (Medium)** — the lost slot is not attributed to the broken machine on the
  capacity surface (see stage 1). `get_machinery_status` does show `grounded`,
  `outOfService` and `readyTick`, so the agent can still diagnose it.
- The breakdown branch does **not** stamp `repairResumeWorkOrderIds`; recovery relies
  on the scheduler's `pausedReason === 'machine breakdown'` check. A pause for a
  different reason (e.g. `frozen_ground` or `machine grounded — service required`)
  will not auto-resume under that recovery and needs an explicit
  `resume_work_order`. This is consistent with the docs ("operator pause is never
  auto-resumed"), so it is noted, not scored as a defect.

## How to fix

- **F1:** in `machinery-system.ts#createMachinerySystem#run`, inside the
  `structuralBreak || brokeDown` branch (line 484), add a once-keyed posting guarded
  by `hasLedgerOnceKey(state.ledger, key)` /
  `postOnceKeyedLedgerEntry` with a key such as
  `breakdown:${machine.machineId}:${clock.yearIndex}:${clock.day}:${workshopJobId}`,
  debiting `losses` (or `repairs`) and crediting `cash`/`accounts_payable` for
  `repairQuote.totalCents` (or a published breakdown-accrual fraction). Emit a notice
  with `enablingTool: 'repair_machine'` and an insurance-eligible loss record if a
  policy covers it, so the event is observable and chargeable exactly once.
- **F2:** apply the stage-1 `excludedMachines` fix.

**Verdict for this stage:** slot removal and resume WORK; finance at failure does
not (F1) → the highest-severity finding of this audit.
