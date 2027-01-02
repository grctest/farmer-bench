# Findings and fixes — potato planter (4-row)

Derived from the current tree on 2026-12-29. Evidence class: **source-verified**.
No runtime probe was run, so nothing here is a runtime-probed result.

Rankings: Critical / High / Medium / Low. Each finding names the exact
file/symbol, a fix, and a positive + negative regression scenario.

## Summary

| Id | Severity | Area | Status |
|---|---|---|---|
| F-01 | Medium | Acquisition / calibration | open |
| F-02 | Medium | Work rate / wear | open |
| F-03 | Low | Zone stand parity | open (dead authority) |
| F-04 | Low | Breakdown alert | open |
| PLANTER-01 | Low | Published order rate | open (documented caveat) |
| F-05 | Low | Late-order window vs catalog window | open |

No Critical or High findings were established for this machine.

---

## F-01 (Medium) — A freshly leased planter is uncalibrated from day one

**Where:** `src/farmbench/tools/registry/machinery.ts` — `lease_machine` handler
(vs `buy_machine`'s `deliveredCalibrationDays` / `kitCalibrationDays` at the
buy path).

**What:** `buy_machine` stamps `calibrationDays` from the catalog capabilities
(`plant → planter`), but the machine object built by `lease_machine` carries no
`calibrationDays`. `calibrationOverdue('planter', undefined, now)` treats a
missing stamp as overdue, so a new leased planter seeds its first potato pass
with `planterSeedErrorPct = 0.12` and the `unevenEmergencePenaltyPct` quality
hit until the agent calls `calibrate_equipment { kind: 'planter' }`.

**Fix:** in the lease handler, stamp the same
`deliveredCalibrationDays(equipment.capabilities ?? [], dayOrdinal(year, day))`
that the buy handler writes.

**Regression:**
- Positive: lease a `potato_planter_4row`, plant once without calibrating; the
  resulting stand has no 12% population thinning and no `PLANTER_UNCALIBRATED`
  notice.
- Negative: a leased planter whose stamp ages past 365 days still receives the
  12% population error and the notice.

---

## F-02 (Medium) — A worn planting implement does not slow the pass

**Where:** `src/farmbench/engine/scheduler/index.ts` —
`conditionScalingAttachment` (the predicate currently limits to `till`/`weed`).

**What:** for `plant`, the bound machine is the tractor and the planter is its
attachment, so `machineWorkRateFactor(attachment.condition)` is never applied to
`productiveHours`. A planter at condition 40–69 (factor 0.8–0.9) still runs at
full tractor rate, contrary to `machinery-labor`'s state-derived rate rule and to
the prompt's Stage 4/6 condition requirement.

**Fix:** include `'plant'` (or every tractor-mounted operation) in the
`conditionScalingAttachment` predicate so the implement's own factor is folded
in once, avoiding a self-referential double count.

**Regression:**
- Positive: two plant orders identical except planter condition (100 vs 55)
  produce a lower `productiveHours` for the worn planter.
- Negative: the same worn planter with a 100-condition tractor does not
  double-count the factor.

---

## F-03 (Low) — `zoneStandPlanterParity` is exported with no caller

**Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`.

**What:** the authority that checks zone stand target population / depth /
down-force parity has no reference anywhere in `src/` (verified by search). The
zoned completion path computes stand fields independently, so the two can drift.

**Fix:** call `zoneStandPlanterParity` from the zoned planting completion (or
remove the export if the parity is not needed).

**Regression:**
- Positive: a zoned stand whose target population differs from the expected
  planting values returns `false`.
- Negative: a matching zoned stand returns `true`.

---

## F-04 (Low) — No `MACHINE_BREAKDOWN` notice is emitted

**Where:** `src/farmbench/engine/observe-alerts.ts` defines `MACHINE_BREAKDOWN`
in the notice→tool map and `HIGH_SEVERITY_NOTICE_CODES`, but
`src/farmbench/engine/machinery-system.ts` never emits a notice with that code.

**What:** a random breakdown sets `outOfService`/`readyTick` and pauses the
active order (`machine breakdown` paused reason), which is observable, but an
unbound/queued machine that breaks on Night produces no inbox alert despite the
mapped severity.

**Fix:** emit one `MACHINE_BREAKDOWN` notice in the wear pass when `brokeDown` is
true, naming `repair_machine` and `readyTick`.

**Regression:**
- Positive: a forced breakdown yields exactly one `MACHINE_BREAKDOWN` notice.
- Negative: a healthy Night tick emits none.

---

## PLANTER-01 (Low, documented caveat) — Published order rate is nameplate 3 ac/h

**Where:** `src/farmbench/tools/registry-work-orders.ts` (`publishedRate`) and
`src/farmbench/engine/scheduler/index.ts` (condition scaling applied at dispatch).

**What:** the work order's `areaRateAcH` is the catalog `acres_per_hour` (3 ac/h);
condition scaling happens later in `productiveHours`. A planning read overstates a
worn unit's pace. Documented as the remaining caveat in the prompt's implementation
notes.

**Fix:** publish an effective (condition-scaled) rate on the readout, or label the
field as nameplate.

**Regression:**
- Positive: a condition-55 unit advertises its derated ac/h.
- Negative: a condition-100 unit still advertises 3 ac/h.

---

## F-05 (Low) — Late-order guard is looser than the catalog planting window

**Where:** `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS`
(`potato: 140`) vs `src/farmbench/catalog/data/crops/potato.json`
(`planting.window.end = 5 May`, ≈ Jan DOY 125), consumed by
`src/farmbench/tools/registry/machinery.ts#latePlantingWindowVerdict`.

**What:** an order placed late enough that delivery lands after 5 May but before
20 May is accepted (only the final-planting/insurance date is enforced), while the
catalog planting window is advisory only.

**Fix:** align the late-order refusal with the catalog window end, or document
explicitly that only the final-planting day gates acquisition.

**Regression:**
- Positive: the first buy whose delivery lands one day past the catalog window is
  refused with the window reason.
- Negative: the same buy one day earlier is accepted.

---

## Dismissed (not findings)

- The prior report's "unexported symbol" entries (`applyMachineLayUp`,
  `runScheduledMaintenance`, `applyCalibrationConsequences`,
  `applyMachineOdometer`, `lay_up_machine` helper) are module-internal helpers
  called on the tick / by tools; they are not required to be exported and are
  live. Not defects.
- COMMON-06 (`recommendationId` schema), COMMON-08 (lay-up no-op), post-invoke
  invariants and the `[potato]` `CROP_SCOPE_MISMATCH` gate were verified resolved
  in current source and are not re-reported.
---

## Implementation status (2027-01-02)

Every finding below was re-checked against the current tree, fixed, and verified
with a regression test. New regression coverage lives in
`tests/unit/entity-readiness/equipment-potato-planter-4row-implementation.test.ts`
(`F-01` .. `F-05`, `PLANTER-01` describe blocks). No golden/reference artifacts
were regenerated (not needed: no reference hash covers these paths).

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/machinery.ts` — `lease_machine` machine object now carries `calibrationDays` from `deliveredCalibrationDays(equipment.capabilities, ordinal, equipment.id, equipment.kind)` (the same stamp `buy_machine` writes). This shared fix was already in the working tree when this pass started; verified without further change. | `F-01 a leased planter arrives calibrated` — positive: `lease_machine potato_planter_4row` returns `OK`, the leased unit has `calibrationDays.planter`, and the resulting potato stand has `populationFactor = 1`; negative: a stamp of day 1 planted on day 380 (past the 365-day interval) still thins the stand. |
| F-02 | Medium | **Implemented and verified** | `src/farmbench/engine/scheduler/index.ts` — `conditionScalingAttachment` predicate already includes `'plant'` (and `'fertilize'`) from the shared fix; the attachment factor is folded into `productiveHours` once and self-referential attachments are excluded. No further change required. | `F-02 a worn planting implement slows the pass` — positive: a condition-55 planter produces lower `progressPct` than condition 100 for the same pass; negative: tractor 55/planter 100 equals tractor 100/planter 55 (factor applied once). |
| F-03 | Low | **Implemented and verified** | `src/farmbench/engine/crop-zones.ts` and `src/farmbench/engine/crop-zone-commit.ts` — `zoneStandPlanterParity` is called from the zoned planting completion (`applyZoneDECommit`) and the zoned stand builder, throwing on population/depth/down-force drift. The dead export is now live. | `F-03 zoned stand planter parity is enforced` — positive: a mismatched zoned stand returns `false`; negative: a matching zoned stand returns `true`. |
| F-04 | Low | **Implemented and verified** | `src/farmbench/engine/machinery-system.ts` — the Night wear pass now pushes a `MACHINE_BREAKDOWN` notice (with `enablingTool: 'repair_machine'` and the `readyTick`) when the seeded breakdown roll fires. | `F-04 a breakdown posts one MACHINE_BREAKDOWN notice` — positive: seeded forced breakdown (condition 45, day 6) emits exactly one `MACHINE_BREAKDOWN` notice; negative: a healthy condition-100 unit on the same night emits none. |
| PLANTER-01 | Low | **Implemented and verified** | `src/farmbench/engine/observe-views.ts` — new `effectiveAreaRateAcHForOrder` and `workOrderGateView` publishes `effectiveAreaRateAcH`; `src/farmbench/engine/observe.ts` (`WorkOrderObservation`) and `src/_elysia/app/src/protocol.ts` (`WorkOrderView`) carry the field. | `PLANTER-01 the work-order readout publishes the effective rate` — positive: a condition-55 planter advertises 2.55 ac/h; negative: a condition-100 planter still advertises 3 ac/h. |
| F-05 | Low | **Implemented and verified** | `src/farmbench/tools/registry/machinery.ts` — `latePlantingWindowVerdict` now takes the catalog crop list and refuses when the delivery lands after the catalog planting-window end (`plantingWindowEndDay`, `deadlineJanDay` = earliest of the final-planting day and the catalog window end); `buy_machine` and `lease_machine` pass `context.catalog.crops.crops`. | `F-05 late orders respect the catalog planting window` — positive: day 39 + 28-day lead (arrival May 6) is refused `LEAD_TIME_AFTER_PLANTING_WINDOW` with `plantingWindowEndDay: 125`; negative: day 38 (arrival May 5) is accepted `OK`. |

### Intentional behaviour changes

- `latePlantingWindowVerdict` now also enforces the catalog planting-window close
  in addition to the later final-planting/RMA date. For potato the planting
  deadline tightens from Jan DOY 140 (May 20) to Jan DOY 125 (May 5), so a new
  or leased planting-capable machine whose delivery lands after May 5 is refused
  with `LEAD_TIME_AFTER_PLANTING_WINDOW` before cash moves.
- The work-order readout now carries `effectiveAreaRateAcH` (the condition- and
  near-service-scaled effective rate) alongside the nameplate `areaRateAcH`.

### Verification commands and results

- `bun test tests/unit/entity-readiness/equipment-potato-planter-4row-implementation.test.ts` → 12 pass, 0 fail.
- `bun test tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` → 13 pass, 4 fail. The four failures (PP4-01 notice, PP4-11 frost forecast, PP4-13 frozen ground x2) are pre-existing in this shared dirty tree and do not touch the six findings above; PP4-09 (late order) passes with the new catalog-window guard.
- `bun test tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts` → 23 pass, 0 fail.
- `bunx biome check` on the touched files → no errors (only pre-existing unused-import/shadow warnings from other work).
