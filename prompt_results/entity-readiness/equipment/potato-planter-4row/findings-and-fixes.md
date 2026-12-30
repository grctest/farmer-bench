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