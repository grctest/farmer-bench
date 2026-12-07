# Findings and fixes

Severity-ranked. All findings are **source-verified**; none were runtime-probed.

## Resolved since prior audit

No prior audit output existed for
`prompt_results/consequences/cross-system/09-maintenance-debt-and-capacity-cascade/`
at run time (the `cross-system/` directory was absent). Overlapping audits in the
sibling `animals/`, `crops/` and `equipment/` consequence folders were treated as
**historical** only and were not used as current proof; no old finding is claimed
resolved here without a current source check.

## F1 (High) — Routine service is an unbounded full restore at a flat fee

- **Where:** `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`
  (the `serviced` construction, `repairMachine(machine, 100 - machine.condition, 0)`),
  priced by `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents`.
- **Caller chain:** Night pass of `createMachinerySystem` → `runScheduledMaintenance`
  → `machineServiceOverdue` (or `maintenanceScheduled`) → `repairMachine` → `repairs`/`cash`
  posting via `applyEffects`.
- **Persisted before/after:** condition e.g. 5 → 100, `lastServiceEngineHours` set,
  `odometerKm` → 0, `maintenanceScheduled` → false. Cash debited by
  `2% * value + 12,000c`.
- **Ledger effect:** balanced `repairs` debit / `cash` credit.
- **Evidence class:** source-verified.
- **Why it matters:** erases wear history, bypasses `GROUNDED_CONDITION = 40`,
  and undercuts `repair_machine`/`repairNetNavCents`, corrupting the repair-vs-replace decision.
- **Exact fix:** in `runScheduledMaintenance`, restore only the service-clock
  state: set `lastServiceEngineHours`, `odometerKm: 0`, clear
  `maintenanceScheduled`, and apply a bounded condition gain (e.g. a published
  service ceiling such as `min(condition + SERVICE_GAIN, 100)` with a small
  constant gain), never `100 - condition`. Price the fee from the actual gain.
- **Positive regression P1:** service a machine at condition 95; hours/odometer
  clocks reset, condition rises by the bounded gain, fee posted once.
- **Negative regression N1:** service a grounded machine at condition 5; it must
  not jump to 100, must remain grounded unless a real `repair_machine` raises it,
  and `repairValueGainCents` must agree with the realised gain.

## F2 (Medium) — Repair idempotency seam has no live caller

- **Where:** `src/farmbench/engine/machinery.ts#applyIdempotentRepair`,
  `#repairCompletionKey`, `#isRepairDuplicate`, `#lastRepairKey`/`#lastRepairTick`.
- **Caller chain:** none. `grep` over `src/farmbench` finds only the definitions
  and the augmenting interface comments.
- **Persisted state:** `lastRepairKey`/`lastRepairTick` are never written.
- **Evidence class:** source-verified (absence).
- **Why it matters:** the prompt requires duplicate repair/replay to be safe. Only
  `repair_machine`'s `REPAIR_ALREADY_PENDING` guard and `completeRepairJob`'s
  `job.complete` guard protect the current paths.
- **Exact fix:** route `repair_machine` and `completeRepairJob` through
  `applyIdempotentRepair(machine, repairCompletionKey(machineId, tick, gain), tick, gain, cost)`,
  skipping the ledger post when `duplicate`.
- **Positive regression P2:** complete a repair once; `lastRepairKey` is stamped
  and cash posts once.
- **Negative regression N2:** replay the same repair at the same tick; condition
  and cash are unchanged (`duplicate: true`).

## F3 (Medium) — Shop repair can return a machine to service with no gain applied

- **Where:** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` vs
  `src/farmbench/engine/shop.ts#openRepairJob`/`#completeRepairJob`.
- **Caller chain:** `openRepairJob` sets `outOfService:true` and `readyTick` and
  debits cash; the Night `completeReadyRepairs` pass clears `outOfService` when
  `readyTick <= ticks` without applying `job.conditionGain`; `completeRepairJob`
  later applies the gain and clears outOfService again.
- **Persisted before/after:** cash already debited; condition unchanged at ready
  tick; gain applied only if the agent calls `complete_repair`.
- **Evidence class:** source-verified.
- **Exact fix:** make `completeReadyRepairs` skip machines with an open shop job
  (workshopJobId matching an incomplete `RepairJobRecord`), or apply the job's
  condition gain there and mark the job complete under one idempotent key.
- **Positive regression P3:** open a shop job; at ready tick the gain is applied
  exactly once.
- **Negative regression N3:** never call `complete_repair`; the machine must not
  silently regain full capacity without the gain, and cash must not be charged
  twice.

## F4 (Medium) — Two deferred-upkeep accrual postings run back to back

- **Where:** `src/farmbench/engine/finance/obligations-night.ts:605-610`
  (`applyUpkeepDeferredAccrual` then `postUpkeepTimeWeightedAccrual`).
- **Caller chain:** Night obligations pass.
- **Persisted state:** `programsState.funds` per-tick and per-year markers for the
  first accrual; a separate marker for the second.
- **Evidence class:** source-verified (call sites); the double-count claim is a
  gap that needs the second accrual's cap to be read.
- **Exact fix:** prove the two accruals share one annual cap, or merge them into a
  single debt accrual posting; correct the "realism_v1 only" comment or gate it.
- **Positive regression P4:** one Night produces one accrual per debt load.
- **Negative regression N4:** replay the same Night; no second accrual posts.

## F6 (Medium) — Repaired capacity does not re-bind or resume the stalled order

- **Where:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`,
  `#releaseStaleMachine`; `src/farmbench/engine/machinery-system.ts#completeReadyRepairs`.
- **Caller chain:** breakdown/grounding pauses the order as `paused_operator`
  (`machinery-system.ts` `pauseWorkOrder`); `autoResumeDecision` holds operator
  pauses unless `allowOperatorResume`; after `MACHINE_HOLD_DAYS = 5` the machine
  binding is released.
- **Persisted before/after:** repaired machine returns to the fleet, but the order
  stays paused (and may be machine-less) until an explicit `resume_work_order`.
- **Ledger effect:** repair cash posted; no automatic capacity restore to the order.
- **Evidence class:** source-verified.
- **Exact fix:** on repair completion, clear the matching operator pause (or set
  `allowOperatorResume`) and re-bind a compatible free machine.
- **Positive regression P6:** repairing the machine bound to a paused order resumes it.
- **Negative regression N6:** a weather/zone pause is still never auto-resumed.

## F5 (Low) — Divergent machine valuation bases across outlets

- **Where:** `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` (haircut +
  hours age) vs `#auctionRealisedGrossCents` (4%/yr age, no haircut, noise).
- **Caller chain:** `sell_machine` and `settle_machine_auction` respectively.
- **Evidence class:** source-verified.
- **Exact fix:** document the intended difference (auction commission/transport)
  or derive the auction book from the same `realisticResaleValueCents` before
  commission/noise.
- **Positive regression P5:** both outlets price the same condition monotonically.
- **Negative regression N5:** a caller-supplied price is ignored in both.
