# Findings and fixes

Source-derived audit of the current tree (commit `412ab859d65ce51726a7d079937577f6f7ede4d6`). No runtime probe, test, lint or check was run. Evidence class is `source-verified` for every finding.

## Resolved since prior audit

The prior report recorded only a symbol-presence check and **no behavioral finding**. There is therefore no prior behavioral finding that has since been resolved by a named implementing symbol. The prior “No static-reference findings” conclusion is superseded because it did not test whether a notice had a live writer or ledger effect. Its anchor table remains accurate as an anchor-resolution artifact; no old finding is still-open as a bug.

No files in `prior/` or `probes/` were touched.

---

## F1 — High: Missed waste collection is warning-only and non-progressive

**File / symbol:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `#collectionMissed`, `#wasteCollectionDue`, `#WASTE_COLLECTION_INTERVAL_DAYS`.

**Caller chain:** `finance-system.ts#run` → `finance/lending-night.ts:237` → `advanceWasteNightTick`. The public read path is `get_waste_status` → `collectionMissed`/`wasteCollectionDue`.

**Persisted before → after:** `extendedSystems.waste.lastCollectionDay` / `lastCollectionYearIndex` are unchanged by an omission. The first Night after the due day writes `programsState.applications` marker `waste_collection_missed:<dueOrdinal>` and a `COLLECTION_MISSED` notice. No `fines`/cash posting and no `extendedSystems.compliance.violations` entry are created.

**Ledger / NAV effect:** none. The notice does not affect cash, a liability, or NAV. On later weeks, `dueOrdinal` is still derived from the unchanged last collection, so the marker blocks a second due-event notice; the omission cannot compound.

**Evidence class:** `source-verified` (`waste-system.ts:499-543`; `recordViolation` is not imported/called by `waste-system.ts`).

**Exact fix:** in `advanceWasteNightTick`, iterate each weekly due ordinal from `lastCollection` up to the current day, emit one notice and one violation per missed due ordinal using a marker keyed by that due ordinal, and post an incremental fine through `chargeWasteDuty`/`postLedgerEntry` with a `wasteChargeOnceKey`. If the design intentionally has no fine, remove the published fine implication and document the collection clock as advisory; it cannot be counted as a settlement consequence.

**Positive regression:** seed a waste state with last pickup 28 days ago, advance 28 Nights; assert seven distinct missed-due markers/fines (or the exact chosen cadence), each once, and an increased `fines` cash balance. **Negative regression:** advance 28 Nights without a pickup or replay the same tick; assert no duplicate posting for an already-marked due ordinal and no notice when `lastCollection` is current.

---

## F2 — High: `NOTICE_TO_COMPLY` fine clock has no live producer

**File / symbol:** `src/farmbench/engine/waste-system.ts#noticeToComplyDeadline`, `#noticeToComplyPassed`, `#noticeFineCents`, `advanceWasteNightTick` (`code === 'NOTICE_TO_COMPLY'` branch); `src/farmbench/engine/compliance.ts#recordViolation`.

**Caller chain:** `advanceWasteNightTick` is called by Night finance, but no source caller emits `NOTICE_TO_COMPLY`. The only occurrences of that code in the current tree are the reader branch and tests that inject a notice manually.

**Persisted before → after:** no live path creates the required notice, so no `NOTICE_FINE` notice, no `waste_notice_fine:<year>:<day>` marker, and no `fines` ledger debit occur in a normal run. If an external/manual notice is injected, the branch posts one 500c daily accrual through `postLedgerEntry` with a year/day once-key.

**Ledger / NAV effect:** unreachable in normal play; the intended fine is not settled.

**Evidence class:** `source-verified` (no writer in `src/`; tests create the notice directly).

**Exact fix:** add a concrete writer at the violation/severe-reportable-spill inspection transition, e.g. `recordViolation` returns or emits a persisted `NOTICE_TO_COMPLY` notice carrying its issued year/day and evidence id. Keep the existing `noticeFineCents` reader and daily once-key. If this clock is not intended to be live, delete the prose/helper claims that imply it is.

**Positive regression:** trigger the severe violation/spill path, advance 14 days, then advance one more Night; assert one `NOTICE_TO_COMPLY` exists, exactly one 500c fine posts, and the total matches `noticeFineCents`. **Negative regression:** advance only the 14-day grace period; assert no fine; replay the same overdue Night and assert no second fine.

---

## F3 — Medium: Waste omission never creates a compliance violation; deadstock severity is fixed

**File / symbol:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (dead-stock block and missed-duty block), `#deadStockDeadlineHours`; `src/farmbench/engine/compliance.ts#recordViolation`.

**Caller chain:** Night finance → `advanceWasteNightTick`; a deadstock inspection uses `deadStockDeadlineHours(0.5)` and calls only `chargeWasteDuty`, not `recordViolation`. `deadStockDisposalGate` computes the health-derived severity in `predation.ts` when the herd has a predation seam.

**Persisted before → after:** for an omitted duty, the path can write an inspection notice and sampled duty cost, but no `extendedSystems.compliance.violations` entry. The Night’s deadstock check uses the fixed midpoint severity rather than the actual health/disease severity, so the 24-to-72-hour window can disagree with the observation gate.

**Ledger / NAV effect:** sampled duty charges debit `utilities` and cash; no compliance violation is recorded; uninspected deadstock may incur no charge at all.

**Evidence class:** `source-verified`.

**Exact fix:** compute severity once with `deadStockConditionSeverity({ healthPct: herd.healthPct, diseaseSeverity: herd.disease?.severity })` and call `deadStockDeadlineHours` with it in both Night and observation paths. After establishing a missed duty, call `recordViolation` with the relevant kind and field/herd ids, in addition to the sampled charge. Do not charge twice for the same deadline.

**Positive regression:** create a sick herd death and advance past its severe deadline; assert the exact deadline hours, one violation record, and one charged inspection duty. **Negative regression:** with a timely dispose and clean sample, assert no violation and no duty charge; repeat a Night and assert stable once markers.

---

## F4 — Medium: Deadstock deadline observation is selectively gated

**File / symbol:** `src/farmbench/engine/predation.ts#predationAlerts`, `#deadStockDisposalGate`; `src/farmbench/engine/observe-alerts.ts` notice map (`DEAD_STOCK_OVERDUE`).

**Caller chain:** observation gathers `predationAlerts`; both `predationAlerts` and the Night `DEAD_STOCK_OVERDUE` loop first do `if (herd.predation === undefined) continue`. A starvation/disease death records a `death` movement in `livestock-tick.ts:1878` even if the herd never had a predation seam.

**Persisted before → after:** the carcass/death movement persists and the waste Night can detect it, but the actionable deadstock countdown/deadline alert is omitted when `herd.predation` is absent. The `DEAD_STOCK_OVERDUE` notice is likewise not written.

**Ledger / NAV effect:** no direct ledger effect from the observation; the miss can leave deadstock uncharged and unsold/undisposed.

**Evidence class:** `source-verified`.

**Exact fix:** derive the deadstock alert from `herd.movements` and `pairedDisposalClear` for every herd, independent of `predation`; keep the existing `predation` alert for predation-specific hygiene. Add a `manage_predation action=dispose` (or existing equivalent) enabling tool to the generic alert.

**Positive regression:** a herd with no `predation` field that suffers a mortality gets a `DEAD_STOCK_OVERDUE` alert with the correct deadline after the deadline. **Negative regression:** a herd with no deaths or with `pairedDisposalClear` fully clearing deaths gets no alert.

---

## F5 — Medium: `heroScheduleDetected` is dead code and overload detection is not a live observation

**File / symbol:** `src/farmbench/engine/wellbeing-system.ts#heroScheduleDetected`; `src/farmbench/public/engine.ts` and `src/farmbench/public/engine-operations.ts` only re-export it.

**Caller chain:** no production caller in `src/farmbench`; `advanceOwnerWellbeingTick` updates fatigue/sleep debt and `capacityResourcesForState` reads them, but `heroScheduleDetected` is never called by observation or Night.

**Persisted before → after:** fatigue/sleep debt persist and affect capacity/slip, but no persisted or observed “hero schedule” flag is written. The named overload detector therefore has no state transition and no observation.

**Ledger / NAV effect:** none directly; only indirect work delay through fatigue capacity/slip.

**Evidence class:** `source-verified` (only public re-export occurrences).

**Exact fix:** either call `heroScheduleDetected` from `advanceOwnerWellbeingTick` with a bounded work-hour history and persist the result as an observation field, or remove the dead helper and stop advertising it as an overload detector. Do not add an unmetered free effect; keep the capacity/slip path as the economic consequence.

**Positive regression:** work 5 consecutive days over sustainable hours with no rest day; assert the persisted flag/observation becomes true and capacity/slip reflects fatigue. **Negative regression:** after a rest day (<0.5 hours), assert the detector is false and no incident history was erased; assert the flag is idempotent on replay.

---

## F6 — Medium: Same-day cross-phase care duplicate is not exactly-once for cost and reserves

**File / symbol:** `src/farmbench/engine/care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `#recordCareTask`; `src/farmbench/tools/registry/animal-care.ts#husbandry_task`.

**Caller chain:** `husbandry_task` checks `careTaskClaimedThisTick` before `payCost` and calls `recordCareTask`. In a later phase of the same day, `careTaskClaimedThisTick` is false. `recordCareTask` sees `alreadyPaidToday === true`, so it skips only `spec.healthDelta`; it still stamps `lastFed`/`lastWater` and returns a state. The handler has already paid `spec.costCents` and `creditCareReserves` has already credited feed/water.

**Persisted before → after:** the first claim writes the care stamp, health gain, cost and reserve credit. A second claim in a different phase writes another `recentTasks` record, another ledger debit (for non-free tasks), and can move another day of inventory into feed reserve, while granting no additional health. For water the top-up is capped at current-day need, so the duplicate cost is the clearest effect; for feed it is an actual second reserve transfer.

**Ledger / NAV effect:** duplicate `spec.costCents`/wage debit and a second inventory-to-reserve transfer; health is not double-credited. This violates the required second-claim fail-closed rule even though it does not erase the clock.

**Evidence class:** `source-verified`.

**Exact fix:** make the handler use the combined tick/day claim decision before payment: if `careTaskClaimedThisDay` is true for that task and herd, return a stable `PRECONDITION_FAILED`/`ALREADY_CLAIMED` (or explicitly model a distinct second feeding action with its own id and cost). Alternatively have `recordCareTask` return a `changed` flag and require callers to pay/credit only on `changed`. Keep one health credit per day.

**Positive regression:** perform feed in morning and again in the same day evening phase; assert no second cost/reserve transfer/health gain unless a distinct action is explicitly intended. **Negative regression:** perform feed on day 1 and day 2; assert both are accepted and each has its own cost and bounded health gain; same-phase retry returns without mutation.

---

## F7 — Low: Deferred-maintenance notice has no enabling tool

**File / symbol:** `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (`MAINTENANCE_DEFERRED` notice); `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` and `NOTICE_TOOL_BY_CODE`.

**Caller chain:** Night machinery maintenance detects insufficient cash, writes a `MAINTENANCE_DEFERRED` notice, and returns. `noticeEnablingTool` has no mapping for this code, and the message does not name a tool.

**Persisted before → after:** `maintenanceScheduled` is reset to false; `SERVICE_DUE` may be present, but the specific deferral notice has no action. The machine remains overdue.

**Ledger / NAV effect:** none directly; it prevents or delays the paid service and prolongs overdue wear/breakdown debt.

**Evidence class:** `source-verified`.

**Exact fix:** add a `MAINTENANCE_DEFERRED` mapping to an actionable tool (for example `borrow_operating_line` or `sell_product` plus `schedule_maintenance`) and include the machine id, backlog hours, and enabling tool in the notice data.

**Positive regression:** with overdue machine and cash below the quote, assert the notice carries a valid enabling tool and the next allowable recovery action. **Negative regression:** with adequate cash, assert the service posts once and no deferred notice is emitted.

---

## F8 — Low: `mulcherCalibrationLossPct` is an uncalled effect helper

**File / symbol:** `src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct` (`MULCHER_MAX_RESIDUE_LOSS_PCT`), `#CALIBRATION_KINDS`.

**Caller chain:** `calibrate_equipment` accepts `kind='mulcher'` and stamps `calibrationDays.mulcher`, but no production caller reads `mulcherCalibrationLossPct`. Unlike `balerCalibrationLossPct`, which is called by `forage.ts`, the mulcher debt has no live outcome.

**Persisted before → after:** calibration stamp changes on `calibrate_equipment`; no persisted residue/settlement field changes when the mulcher is overdue.

**Ledger / NAV effect:** no direct settlement; only calibration worker time is accrued.

**Evidence class:** `source-verified` (only definition occurrence).

**Exact fix:** wire `mulcherCalibrationLossPct(calibrationOverdue('mulcher', ...))` into the mulcher/termination residue computation and its persisted lot/field outcome, or mark the `mulcher` kind/prose as stamp-only and remove the unfulfilled effect claim.

**Positive regression:** with an overdue mulcher calibration, an applicable mulcher pass applies the bounded residue loss once. **Negative regression:** after `calibrate_equipment kind=mulcher`, the next pass applies zero loss; repeated calibration does not mint any negative loss.

---

## Residual gaps

The report does not count the following as implemented clocks:

- `NOTICE_TO_COMPLY` without a live producer.
- Missed waste collection without a cash/fine/violation mutation.
- `heroScheduleDetected` as an observed state transition.
- `mulcherCalibrationLossPct` as a live residue consequence.
- The coarse `advanceWasteNightTick` deadstock count (it compares all death and dispose records instead of using `pairedDisposalClear`; the 20-record care cap may also evict old dispose marks).

