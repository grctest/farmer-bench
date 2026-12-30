# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/scenario-prompts/40-ipm-scout-farmer.md`. Evidence class for every finding below is **source-verified**; none is runtime-probed.

Prior-audit IDs carried forward where the defect still exists: **IPM-01**, **IPM-02**. Resolved (not re-listed): `M-40-3` (`sprayThresholdBlock` now skips scout-before-spray when the crop has no pest profile), `H-40-1` (`pestDegreeDayPressure` has live callers).

---

## Critical

None found. No harness crash, no money mint, no invariant-breaking state corruption in the IPM path.

## High

### IPM-01 — Spray threshold decision is not re-checked at activation or resume (High, re-opened)

- **Where.** `src/farmbench/tools/registry/field-work.ts:396` calls `sprayThresholdBlock` only in the `spray_field` booking handler. `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` re-runs `checkStandardSprayBlocks` (line ~777) for a spray order but never calls `sprayThresholdBlock`. `src/farmbench/tools/registry/scheduler.ts` `activate_work_order` resume path is likewise threshold-agnostic.
- **Impact.** A queued spray booked while `treatment.treat === true` can be activated later (up to the queue's lifetime) even after a fresh scout says `treat=false`, after a completed pass, or after a field state change. Economically exploitable and defeats the "spray only when it pays" contract.
- **Fix.** In `activateOperationWorkOrder`, after resolving `order`/`targetField` for `order.operation === 'spray' && order.effectData?.kind === 'spray_field'`, call `sprayThresholdBlock(state, order.fieldId, order.effectData.productId)` and return its code (`BELOW_ACTION_THRESHOLD` / `ENABLING_TOOL_REQUIRED`+`SCOUT_REQUIRED` / `RESISTANCE_LIMIT`) with an `enablingTool` before binding resources. Do the same in the resume path (`scheduler.ts` around `autoResumeDecision`).
- **Positive regression.** Book a spray at above-threshold; re-scout below threshold; `activate_work_order` returns `BELOW_ACTION_THRESHOLD` and the order remains queued/refused, cash untouched.
- **Negative regression.** Book and activate a spray with a fresh above-threshold scout; activation still succeeds and the spray settles.

### IPM-02 — Zone-scoped scout persists a field-level pressure/treatment record (High, re-opened)

- **Where.** `src/farmbench/tools/registry/field-work.ts` `scout_field` (lines ~925–980) writes one `scoutingEntry` into `field.scoutingHistory` with `pressure = max(observed.weeds, observed.insects, observed.disease)` and the field-level `treatment`, whether or not `zoneId` was supplied; the zone branch only also stamps `lastScouted*`/`pestLevel`/`diseaseLevel` on the zone. `sprayThresholdBlock` (`field-work-resistance.ts:118`) reads only `field.scoutingHistory` and applies it to a whole-field spray.
- **Impact.** Scouting one zone (which may be the clean or the infested strip) can either authorise a whole-field spray or block one, using a treatment decision computed from the whole-field `quality`; the record lies about its scope.
- **Fix.** Add `zoneId?: string` to `ScoutingObservationState`/the walk entry, persist the scoped components and the zone's own profile/treatment. In `sprayThresholdBlock`, require a record whose scope covers the field (`zoneId === undefined`) or verify that every targeted zone has its own above-threshold record. Keep `get_scouting_history` showing the scope.
- **Positive regression.** Scout a clean zone → whole-field `spray_field` refused `BELOW_ACTION_THRESHOLD`; scout a zone with pressure → zone-targeted spray allowed but whole-field spray still requires whole-field (or all-zone) evidence.
- **Negative regression.** Unscoped `scout_field` continues to produce a field-level record that authorises a whole-field spray as today.

### IPM-03 — Duplicate scouting record IDs between free walk and paid visit (High, new)

- **Where.** Three independent allocators write `SCOUT-<field>-<year>-<day>-…` records:
  - `field-work.ts` `scout_field`: `SCOUT-${fieldId}-${yearIndex}-${day}-${lastSequence + 1}` where `lastSequence` scans only `field.scoutingHistory`.
  - `info-economy.ts` `scout_field_visit`: `SCOUT-${field.id}-${yearIndex}-${day}-${totalInInfoHistory + 1}` where `totalInInfoHistory` sums `info.scoutingHistory` across all fields.
  - `registry/labor.ts#applyWorkerScoutingEffect`: `SCOUT-${fieldId}-${yearIndex}-${day}-${taskId}`.
  `src/farmbench/engine/scouting.ts#nextFieldScoutingId` exists to unify these (its doc says "shared by the walk and the paid visit") and has **zero callers**.
- **Impact.** On a fresh farm, a walk followed by a visit on the same field/day both produce `SCOUT-F-001-<year>-<day>-1`, so `field.scoutingHistory` holds two distinct records (different `pressure`, different `treatment`) under the same id. The spray gate's `.find()` then picks one of two colliding records; `get_scouting_history` shows the collision; no invariant catches it.
- **Fix.** Route all three writers through `nextFieldScoutingId(state, fieldId, source)` (add a `'worker'|'labor'` source tag) and extend the `info.scoutingHistory` scan to include field walks. Add an invariant in `invariants-sensing-marketing-water.ts` asserting unique ids in `field.scoutingHistory` and `infoNetwork.scoutingHistory`.
- **Positive regression.** Walk then paid visit on the same field/day yields two distinct ids (`…-1-W`, `…-1-V`); no duplicate in either store; the spray gate reads the newest.
- **Negative regression.** A single walk alone still produces exactly one record with a unique id.

### IPM-04 — Resistance gate uses the field-wide peak instead of the product's mode (High, new)

- **Where.** `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision(state, fieldId)` returns `fieldMoaResistance(state.workOrders, fieldId)` (a peak across all modes, `agronomy.ts#fieldMoaResistanceDetail`) and `blocked = resistance >= RESISTANCE_SPRAY_GATE` (0.9). `sprayThresholdBlock` consumes it without passing `productId`. The scouting advice string still says "rotate mode of action before another spray pass".
- **Impact.** Once any single mode saturates at 0.9, every spray on the field — including a different mode that the agent correctly rotated to — is refused with `RESISTANCE_LIMIT`. The persona's resistance-management strategy is impossible to execute after a single mode fails.
- **Fix.** Parameterise the decision by mode at the gate: `sprayResistanceDecision(state, fieldId, productMode(productId))` returning the per-mode factor (`fieldMoaResistanceDetail` already exposes per-mode factors internally — return the map or a lookup), and block only when that mode is ≥ gate. Keep the peak for the observation readout. Update `sprayThresholdBlock` to pass the product's mode and keep the refusal code.
- **Positive regression.** Set mode A to 0.95; a mode-B product books and activates without `RESISTANCE_LIMIT`.
- **Negative regression.** Mode A at 0.95 still refuses the mode-A product with `RESISTANCE_LIMIT`.

## Medium

### IPM-05 — `projectResistanceTrajectory` does not reset the same-mode streak per season

- **Where.** `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (line ~1308) starts `streak = 0` and increments once per use with no per-season reset; live `agronomy.ts#fieldMoaResistanceDetail` resets `priorStreak` at each year boundary.
- **Impact.** The published 3-season trajectory (live caller: `observability.ts` `get_work_windows`) overstates resistance growth relative to what a real multi-year run books, so the projection is misleading. Also the projection is not published on the pest/field desk where the agent decides.
- **Fix.** Reset `streak` at the start of each season inside `projectResistanceTrajectory` (or implement it by invoking the live `fieldMoaResistanceDetail` over synthetic orders), and add `resistanceTrajectory` to `get_field_status`'s `resistanceRisk` block (and the pest desk projection).
- **Positive regression.** 3 seasons × 2 same-mode uses projects the same year-1 and year-2 values as a live multi-season `fieldMoaResistance` reconstruction.
- **Negative regression.** `sameModeUsesPerSeason: 0` still returns the same value each season.

### IPM-06 — Pest alerts omit stage susceptibility and use guild-agnostic pressure

- **Where.** `src/farmbench/engine/pests.ts#pestObservationAlerts` (line ~804) calls `pestTreatmentDecision({profile, pressure, cropValueCentsPerAcre})` with no `stageSusceptible`, and builds `pressure` from `pestScoutingAccumulatedPressure(history)` (max over any focus/guild in the 7-day window). `observe-alerts.ts` `pestPressure` does the same. `get_field_status` `thresholdStatus` compares against `actionThreshold`.
- **Impact.** An alert can fire on a non-susceptible stage, or against the wrong guild, and the agent then calls `spray_field` and is refused by `treatment.treat` / `matchingScout`. Alerts and gate disagree.
- **Fix.** Pass `stageSusceptible = profile.susceptibleStages === undefined || profile.susceptibleStages.includes(stage)` into the alerts/`pestPressure` decision, and compute pressure per profile kind (use the record's `treatment.profileId` where available). Publish the economic threshold consistently in `get_field_status`.
- **Positive regression.** Scouting pressure above threshold at a non-susceptible stage emits no alert.
- **Negative regression.** A susceptible-stage above-threshold read still emits `pest:threshold:<field>:<profile>` with `enablingTool: 'spray_field'`.

### IPM-07 — Recent-control suppression barely moves the walk's `treat` boolean

- **Where.** `src/farmbench/engine/pests.ts#pestAdvisoryPressure` calls `pestDegreeDayPressure` with `rotationPressure: observedPressure`, giving observed/recent-control 15% weight for weeds/insects (line ~1059) and 40% for disease (`diseaseInfectionPressure` inoculum). `pestEpidemiologyAdvice`'s `pestTreatmentDecision` has no `recentControlActive` input; the `treated` boolean only becomes an advice sentence in `field-work.ts` (~line 1059).
- **Impact.** Immediately after a completed pass, with accumulated GDD share saturated, the walk can keep `treatment.treat === true`, so `spray_field` will accept a second same-guild spray (a different mode/product) the same or next day. That contradicts "re-scout before retreating" and drives over-application.
- **Fix.** Feed recent control into the decision: e.g. `pestTreatmentDecision({..., recentControlActive})` that forces `treat=false` inside a minimum interval (or scale pressure by a control factor), and make `sprayThresholdBlock` refuse a second spray within `MIN_RETREATMENT_DAYS` unless a new scouting read was taken after the pass.
- **Positive regression.** After a completed spray, a same-day/every-few-days re-scout yields `treat=false` and `spray_field` returns `BELOW_ACTION_THRESHOLD`.
- **Negative regression.** Once the interval passes and a fresh above-threshold scout is recorded, booking succeeds again.

### IPM-08 — Paid `scout_field_visit` is dominated by the free `scout_field` walk

- **Where.** `info-economy.ts` `scout_field_visit` computes `treatment` from `observed.insects`/`observed.disease`/`weedPressure` (instantaneous) with `pestTreatmentDecision`; `field-work.ts` `scout_field` uses `pestEpidemiologyAdvice` (accumulated GDD + persisted infection + leaf wetness) at no cash and no owner-hour cost.
- **Impact.** The persona pays cash/hours for a visit whose treatment advice is less model-consistent than the free walk, and the two records can disagree. Agents may over-spend on visits.
- **Fix.** Either price the walk (small owner-hour cost, matching its information value) or have the visit use `pestEpidemiologyAdvice`/the persisted `infectionPressure` for its treatment block, and have the walk mark itself advisory-only.
- **Positive regression.** A paid `focus=pest` visit and a walk on the same field/day agree on `profileId` and `treat`.
- **Negative regression.** Visit fees and owner-hour gates are unchanged.

## Low

### IPM-09 — `nextFieldScoutingId` has zero callers

- **Where.** `src/farmbench/engine/scouting.ts:308`. Its doc says "shared by the walk and the paid visit"; no production or test caller exists.
- **Fix.** Either wire it (preferred — see IPM-03) or delete it and correct the doc comment.
- **Positive/negative regression.** Covered by IPM-03; a unit test that asserts the helper is used by both handlers.

### IPM-10 — Booking-time label checks see an unbound operator and can record a spurious RUP violation

- **Where.** `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` sets `applicatorCertified = applicatorCertifiedFor(state, input.operatorId)` where `operatorId` comes from the booking args (often empty when the order will auto-bind at activation). For a RUP product in `standard` policy this records a `spray_rup` violation during booking.
- **Impact.** A compliant booking that will bind a certified operator at activation still accrues a RUP violation row, which the Night inspection lottery can penalise.
- **Fix.** At booking, if no `operatorId` was supplied, treat `applicatorCertified` as "pending" and defer the RUP label cut to activation (where `operatorId` is resolved), or skip attributing the violation until activation succeeds.
- **Positive regression.** A RUP spray booked without an operator, activated with a certified operator, accrues no `spray_rup` violation.
- **Negative regression.** A RUP spray activated with an uncertified operator still records/refuses.

---

## Prior findings status

| Prior ID | Status | Evidence |
|---|---|---|
| `M-40-3` | resolved — `sprayThresholdBlock` `scoutingApplicable` returns false when `pestProfileForCrop` is undefined | source-verified (`field-work-resistance.ts:154`) |
| `H-40-1` | does not reproduce — `pestDegreeDayPressure` has live callers (`field-work-advisory.ts`, `observe-views.ts`, `pests.ts` advisory) | source-verified |
| `IPM-01` | still open (High) | this report |
| `IPM-02` | still open (High) | this report |
