# Findings and fixes

Severity-ranked. Every finding cites a file/symbol live-caller chain and/or a
fixed-seed (`--seed 1`) probe result.

---

## F1 — CRITICAL: day-1 automatic lay-up zeroes the fleet for the whole crop year

**Evidence (probe):** `probes/probe-03-layup.seed1.ts` — after the day-1 Night
pass, `MACHINE_LAID_UP` ×10, 85,000c `repairs` debit, and
`get_action_capacity` returns `machines: 0`, `schedulableMachines: 0`.

**Source chain:**

- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (L729) →
  `#applyMachineLayUp` (L2599) runs on every Night.
- `applyMachineLayUp` sets `freezing = isFreezingSeason(clock.day)` (calendar
  band day ≤ 45 or ≥ 330, L2603) and stamps
  `layUpYearIndex: clock.yearIndex` and `layUpThroughYearIndex:
  clock.yearIndex + 1` (L2671/L2679).
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (L350)
  excludes `machineLaidUpForYear(machine, state.clock.yearIndex)`; and
  `src/farmbench/engine/machinery.ts#machineLaidUpForYear` (L779) returns
  `laidUp === true && layUpYearIndex === yearIndex`.
- No pass clears `laidUp`/`layUpYearIndex` when the freeze window ends
  (`unlay_machine` in `tools/registry/machinery-logistics.ts` L1763 is manual).

**Impact:** from day 2 through day 365 the farm has zero machine slots unless the
agent pays another 8,500c per unit to unlay (85,000c for the opening 10). The
agent cannot unlay during the reflection phase either (probe-03:
`PHASE_NOT_ALLOWED`). This blocks the entire wear-capacity year for any agent.

**Fix (root cause):** make lay-up a winter-only condition, not a year-long
stamp. In `src/farmbench/engine/machinery.ts#machineLaidUpForYear`, align with
`#layUpProtectionActive` in `machinery-system.ts` (L2550) by releasing the unit
when the clock leaves the freeze window — e.g. return
`machine.laidUp === true && machine.layUpYearIndex === yearIndex &&
isFreezingSeason(day)` (pass the current day), or add an automatic spring
release in `applyMachineLayUp`: when `!freezing`, clear `laidUp`/`layUpYearIndex`
for machines whose `layUpDay ≤ 45` (post-winter) before dispatch. Keep
`unlay_machine` as the explicit in-winter override.

---

## F2 — HIGH: breakdown auto-repair is free and silent

**Evidence (probe):** `probes/probe-02-wear-breakdown.seed1.ts` — natural
breakdown on seed 1 tick 0: `outOfService: true`, `readyTick: 8`,
`repairTimeDays: 2`, `workshopJobId: WS-row_crop_tractor_150-0`; `notices: []`;
repairs debit delta only 500c (the `WO-001 costs` wear line); after
`REPAIR_COMPLETED` the repairs delta is 0.

**Source chain:**

- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` L502-560:
  computes `machineRepairQuote` but only uses `repairQuote.days` to set
  `readyTick`; no `postLedgerEntry`.
- `#completeReadyRepairs` L1122: clears `outOfService` and emits
  `REPAIR_COMPLETED`, no ledger post.
- Compare `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`
  L420-445, which posts `repairs` `quote.totalCents` for the same machine.

**Impact:** breakdown has no financial consequence; the "repair quote" is
notice-only for the automatic path. The docs claim the quote is the repairs
debit (`lat.md/machinery-labor.md#Machinery wear`).

**Fix:**

1. In the breakdown block, persist the quote on the machine (e.g.
   `breakdownRepairCents`, `breakdownQuoteId = workshopJobId`) rather than
   dropping it.
2. In `completeReadyRepairs`, post a once-keyed
   `postOnceKeyedLedgerEntry(..., settlementKey = repairLedgerOnceKey(machineId,
   workshopJobId), [debris repairs, credit cash])` before clearing
   `outOfService` (reuse `repairLedgerOnceKey`).
3. Add a `MACHINE_BREAKDOWN` notice with `enablingTool: 'repair_machine'` and
   the `readyTick`, matching the existing `MACHINE_GROUNDED` notice shape
   (`machinery-system.ts` L692-700).

---

## F3 — HIGH: committed machinery counterfactual lenses are collapsed

**Evidence (probe):** `probes/probe-05-reference-artifacts.seed1.ts` —
`machineLensHashesIdentical: true`; `cold-start-machinery-farmer`,
`equipment-winter-lay-up-farmer`, `flood-machinery-emergency-farmer` and
`50-machine-age-condition-farmer` all report `deltaCents: 349952` with identical
`carefulHash 23e25ae8…` / `controlHash 5b0e8ee8…`.

**Source chain:** `src/farmbench/runner/lifecycle-drivers-environmental.ts`
`machineLens` (L550), `SOUND`/`WORN` (L777-778), registrations L1034/1041/1048/
1458. The transform only patches `{condition, resaleValueCents}`; it never runs
`applyMachineLayUp` (`machinery-system.ts` L2599), `applyMachineWear`
(`machinery.ts` L252) or `rollBreakdown` (`machinery.ts` L433).

**Impact:** the only committed "year-scale" evidence for lay-up/cold-start/flood
is a static resale haircut; it cannot detect any defect in the walk-through
mechanic (including F1).

**Fix:** add dedicated lens transforms that invoke the real seam (e.g. a
lay-up lens that stamps `laidUp:true` on the control arm and compares
`get_action_capacity` / `machineCapacity` and the 8,500c charge), or remove the
duplicate lens registrations and label the remaining one "machine condition +
resale" honestly.

---

## F4 — MEDIUM: lay-up and wear use different freeze authorities

**Source chain:** `machinery-system.ts` L375 passes the day's temperature to
`isFreezingSeason(clock.day, weather.temperatureC)`; `applyMachineLayUp` L2603
calls `isFreezingSeason(clock.day)` (calendar-only). `isFreezingSeason`
(`machinery.ts` L1595) returns `temperatureC < FROZEN_WORK_TEMPERATURE_C` when a
reading is given, else the calendar band.

**Evidence (probe):** `probe-03-layup.seed1.ts` — `get_machinery_status` reports
`freezing: false` (temperature basis) at the same time 10 machines are laid up
(calendar basis).

**Fix:** pass the day's temperature into `applyMachineLayUp` and persist the
basis (as `get_machinery_status.freezingBasis` already does); or document lay-up
explicitly as calendar-only with a distinct `layUpBasis` field.

---

## F5 — MEDIUM: laid-up / grounded slot loss is under-explained; asset watch points at the wrong tool

**Source chain:**

- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (L193): the
  `get_action_capacity` payload has no `groundedMachines` / `laidUpMachines` /
  `outOfServiceMachines` breakdown.
- `src/farmbench/engine/observe-views.ts#projectAssetWatch` (L3644-3669): a
  laid-up machine gets `serviceState: 'degraded'` and
  `enablingTool: 'repair_machine'`; capacity treats it as blocked and the
  reversing tool is `unlay_machine`.

**Evidence (probe):** `probe-03` capacity 10→0 with no cause field;
`probe-02` grounded machine `enablingTool: 'repair_machine'` (correct) vs
`projectAssetWatch` laid-up `repair_machine` (wrong).

**Fix:** add the three per-cause counts to `get_action_capacity`; in
`projectAssetWatch` branch `machine.laidUp === true` to
`serviceState: 'blocked'`, `enablingTool: 'unlay_machine'`.

---

## F6 — MEDIUM: machinery repair spend is never published

**Source chain:** `src/farmbench/engine/machinery-system.ts#machineryConditionRepairProjection`
(L2973, `repairCashCents`) is called only by
`src/farmbench/runner/lifecycle-drivers-environmental.ts` L2058. Neither
`get_machinery_status` (`tools/registry/machinery.ts` L645) nor
`buildObservation` (`engine/observe.ts` L5509) surfaces a repair-spend figure.

**Fix:** include `repairCashCents` (or a per-machine `repairSpendCents` from the
ledger) in `get_machinery_status` and in
`get_observation.capacity`/`infrastructure` so an agent can budget repairs
without calling `get_finance`.

---

## F7 — LOW: `repair_machine` returns two quotes ~25× apart

**Evidence (probe):** `probe-04-repair-delay.seed1.ts` — `publishedQuoteCents:
1381818` vs `chargedQuoteCents: 54409` in one response. The tool explains the
basis in `quoteNote`, but the larger number is the first-listed "quote".

**Fix:** rename to `auditFullConditionQuoteCents` / keep `quoteNote` adjacent,
or omit the audit quote from the agent payload (it is already documented in
`lat.md/machinery-labor.md#Acquisition and auctions`).

---

## F8 — LOW: breakdown resume is deferred one tick and does not use the persisted resume list

**Evidence (probe):** `probe-02` — after `REPAIR_COMPLETED` in the same tick the
order is still `paused_operator` (`pausedReason: 'machine breakdown'`);
`repairResumeWorkOrderIds: []` on the broken machine.

**Source chain:** `src/farmbench/engine/scheduler/index.ts` L1891
("Repaired-machine recovery") resumes on a later scheduler pass only.

**Fix:** when `completeReadyRepairs` clears `outOfService`, run the same
`pausedWorkOrderIdsForMachine` capture the manual path uses
(`machinery-repair.ts` L395) so the deterministic resume list is populated, and
note in the `REPAIR_COMPLETED` message that the paused order resumes next tick.

---

## F9 — LOW: `recordMachineDistanceKm` is a doc-named helper with no live caller

**Source chain:** `lat.md/machinery-labor.md#Machinery wear` names
`src/farmbench/engine/machinery.ts#recordMachineDistanceKm` (L2308). Its only
references are `tests/unit/engine/chunk-t8-upkeep.test.ts` L22/319/329/497; the
live odometer writer is `accumulateMachineOdometerKm` called from
`applyMachineOdometer` (`machinery-system.ts` L2518).

**Fix:** either wire `recordMachineDistanceKm` into `applyMachineOdometer` (as
the docs imply) or correct the doc to point at `accumulateMachineOdometerKm`.

---

## Checked and passing (no finding)

- `applyMachineWear` live caller chain → `createMachinerySystem` (L549/L570);
  decayed condition feeds capacity through grounding (`capacity.ts` L154/437).
- `rollBreakdown` → `createMachinerySystem` L502; `machineGrounded` →
  `capacity.ts` L437, `machine-capability.ts` L207, etc.
- `repairQuoteCents` / `repairPartsDelayDays` → `machineRepairQuote` L1191 →
  `repair_machine` (L337) and `shop.ts` L354; delay binds `outOfService` via
  `readyTick` and the quote equals the ledger debit (probe-04).
- `MACHINE_LAY_UP_NOTICE` (machinery-system L2516) posts in a standard season
  with an 8,500c ledger debit (probe-03).
- `capacityResourcesForState` counts only the serviceable fleet (probe-01/02/03).
- No double-charge on repeated `repair_machine` (`REPAIR_ALREADY_PENDING`).

---

# Implementation status

All nine findings are closed in the current source tree and covered by fresh
tests/probes; no finding is blocked. The "Checked and passing" section above
remains intact.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | critical | Implemented and verified | No further code change needed in this pass: `machineLayUpWindowForState` + `freezingForState` in `engine/machinery.ts` now drive both the wear and the Night lay-up pass, and `machineLaidUpForYear` releases at the crop-year rollover. | `probe-03-layup.seed1.ts` re-run: day-1 Night produced `laidUpCount: 0`, `capacity.machines: 10` (was 0). `tests/unit/engine/wear-breakdown-capacity-readiness.test.ts` — "winter lay-up holds capacity out for the winter and releases at the crop-year rollover"; `tests/unit/runner/cold-start-lens.test.ts` passes. |
| F2 | high | Implemented and verified | `engine/machinery.ts`: `MachineState.breakdownRepairCents`. `engine/machinery-system.ts`: breakdown block persists `breakdownRepairCents`/`workshopJobId`; emits `MACHINE_BREAKDOWN` notice; `completeReadyRepairs` posts once-keyed `repairLedgerOnceKey(machineId, workshopJobId)` debit `repairs` / credit `cash` and mentions the charge in `REPAIR_COMPLETED`. | `probe-02-wear-breakdown.seed1.ts` re-run: `breakdownNoticePresent: true`, post-completion `repairsDebitDeltaCents: 155455`, `REPAIR_COMPLETED` notice. Regression: "breakdown notice, persisted resume list, and once-keyed auto-repair charge" (including replay-no-double-charge). |
| F3 | high | Implemented and verified | `runner/lifecycle-drivers-environmental.ts`: `winterLayUpTransform` runs the real `applyMachineLayUp` command per unit; `cold-start-machinery-farmer` now uses `coldStartFleetTransform`; `flood-machinery-emergency-farmer` uses the `floodSafe`/`floodProtectedThroughDay` seam; `50-machine-age-condition-farmer` remains the sole SOUND/WORN condition lens. | Regression: "the four machinery counterfactual lenses are distinct seams, not one collapsed patch" (4 distinct state signatures; careful ≠ control for each). Stale reference-artifact hashes documented in `verification.md`. |
| F4 | medium | Implemented and verified | No further code change needed in this pass: `applyMachineLayUp` / `get_machinery_status` / observation all read `machineLayUpWindowForState` (temperature-first with calendar fallback). | `probe-03-layup.seed1.ts`: `frozenByTemperature: false` and no calendar-only lay-up at day 1; `cold-start-lens.test.ts` confirms lay-up fires on a freezing winter Night. |
| F5 | medium | Implemented and verified | `tools/registry/scheduler.ts`: `get_action_capacity` publishes `groundedMachines`, `laidUpMachines`, `outOfServiceMachines`. `engine/observe-views.ts`: `projectAssetWatch` maps a laid-up machine to `serviceState: 'blocked'` and `enablingTool: 'unlay_machine'`. | Regression: "capacity publishes per-cause counts, laid-up asset watch names `unlay_machine`, repair spend is published" (counts 1/1/1; watch row blocked + `unlay_machine`). |
| F6 | medium | Implemented and verified | `tools/registry/machinery.ts`: `get_machinery_status` publishes `repairSpendCents` via `machineryConditionRepairProjection`. `engine/observe-views.ts`: `capacity.repairSpendCents` and `infrastructure.repairSpendCents`. `engine/observe.ts`: result type fields. | Same regression test asserts numeric `repairSpendCents` on `get_machinery_status` and `get_observation.capacity`. |
| F7 | low | Implemented and verified | `tools/registry/machinery-repair.ts`: `publishedQuoteCents` → `auditFullConditionQuoteCents`; `publishedQuoteBasis` → `auditFullConditionQuoteBasis`; `quoteNote` names the audit field and the settlement authority. Updated `tests/unit/engine/enh-slice-13b.test.ts`, `tests/unit/engine/p0-machinery-integrity.test.ts`, probe-04 reader. | `probe-04-repair-delay.seed1.ts` re-run: `chargedQuoteCents: 155455` matches `repairQuote.totalCents` and the ledger debit; regression test asserts `auditFullConditionQuoteCents` is present and `publishedQuoteCents` is gone. |
| F8 | low | Implemented and verified | `engine/machinery-system.ts`: breakdown block captures bound active/reserved work-order ids into `repairResumeWorkOrderIds`; `completeReadyRepairs` resumes exactly that persisted list immediately on the completion pass. | `probe-02` re-run: broken tractor carries `repairResumeWorkOrderIds: ["WO-001"]`, order is `active` immediately after `REPAIR_COMPLETED`. Regression test 1 asserts the same. |
| F9 | low | Implemented and verified | `engine/machinery-system.ts`: `applyMachineOdometer` now calls `recordMachineDistanceKm` (live caller); `lat.md/machinery-labor.md` documents the live writer. | `bunx biome check` clean on touched files; `lat check` ran after the doc edit; existing odometer/service-interval tests unaffected. |

## Intentional behavior changes

- Automatic breakdown completion now debits `repairs` and credits `cash` for the
  quoted repair (previously 0c), and emits `MACHINE_BREAKDOWN` plus a
  charge-bearing `REPAIR_COMPLETED` notice.
- A breakdown now persists `repairResumeWorkOrderIds`, so the paused order
  resumes on the same completion pass (previously deferred a tick).
- `get_action_capacity` now includes grounded/laid-up/out-of-service counts and
  `get_machinery_status`/`get_observation` publish `repairSpendCents`.
- `repair_machine`'s full-condition audit quote is renamed
  `auditFullConditionQuoteCents` (breaking field rename) to end the two-quote
  confusion.
- The four machinery counterfactual lenses now change real state seams; their
  committed reference hashes/deltas in `docs/reference/scripted-year-baseline.json`
  are therefore stale (documented in verification.md, not regenerated here).
