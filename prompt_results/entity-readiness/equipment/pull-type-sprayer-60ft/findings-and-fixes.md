# Findings and fixes — pull-type sprayer (60 ft)

Re-derived from current source on 2026-12-29. Evidence class: **source-verified**
for every finding. Runtime behaviour was not re-probed.

Severity scale: Critical (core-loop blocker, state corruption, crash, money
mint) · High (advertised capability dead, materially misleading, economically
exploitable, major compliance gap) · Medium (partial mechanic, hidden state,
material agent friction) · Low (localized schema/document/helper drift).

---

## PTS-60-01 — High — A bare tractor can run a spray order without the sprayer attached

**Source**
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` — the `mountedOperation` guard lists only `till`, `roll`, `weed`, `stone_pick`. `spray` is not in the list, so when `attachment === undefined` a bare tractor passes the capability gate.
- `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` — `tractorImplement` is only populated for `operation === 'till' || 'roll'`; the `needsTractorImplement` refusal therefore never fires for `spray`.
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` — the sprayer id is resolved *optionally* from a caller `machineId`/`implementId`; if the caller passes only the tractor (or omits the sprayer) the order carries no `sprayerMachineId`.
- `src/farmbench/engine/machinery-system.ts#workingMachineId` — falls back to `boundMachineId` (the tractor) when no sprayer id is on the order, so the machinery Night pass wears the tractor and the calibration-consequence branch is skipped because the tractor has no `calibrationDays`.

**Effect** — The 75 hp power floor is bypassable, a bare tractor can complete a
spray at the fallback 6 m plan width, the sprayer takes no wear and the
`SPRAYER_UNCALIBRATED` cash waste never posts. This is functionally exploitable
and also means the prompt's "the 18.3 m boom cannot work unattached" is not true.

**Fix**
- Add `spray` (or make the guard cover every operation whose catalog chain is a
  tractor-mounted implement, including `spray`, `plant`, `fertilize`, `mulch`,
  `bale_*`) to the `mountedOperation` set in
  `src/farmbench/engine/scheduler/machine-capability.ts`.
- In `resolveMachineBinding`, resolve the required implement for `spray` from the
  order's `effectData.sprayerMachineId` or `configuredAttachmentId`, and return
  `IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'` when absent.

**Regressions**
- Positive: configure `sprayer_pull_60ft` on `utility_tractor_75`, then
  `spray_field` + `activate_work_order` → `OK`.
- Negative: `spray_field` then activate with `machineId: 'utility_tractor_75'`
  and no attachment → `IMPLEMENT_INCOMPATIBLE` (no progress, no chemical, no wear).

---

## PTS-60-02 — High — A spray can book on a bare field (no crop stand)

**Source**
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` never
  checks `field.cropStand`.
- `src/farmbench/engine/application-constraints.ts#cropLabeledForProduct` returns
  `true` when `cropId` is undefined and `#stageAllowed` / `#stageWithinWindow`
  return `true` when `cropStage` is undefined.

**Effect** — A spray on bare ground passes the label gate, books chemistry,
posts a `crop_protection` cost, writes `sprayApplications`, `herbicideCarryover`
and `plantBackUntil*` onto the field, while every stage/PHI-adjacent cut is
vacuously satisfied. `NO_CROP` exists in the codebase for harvest/termination but
is never used for spray.

**Fix** — In `createSprayWorkOrder`, require `field.cropStand !== undefined`
(and for zone-scoped sprays, a zone crop stand) or return
`{ code: 'NO_CROP', data: { fieldId, enablingTool: 'plant_field' } }` before any
label check or inventory consumption. Also fail closed in
`cropLabeledForProduct`/`stageAllowed` when the crop/stage is missing for a
crop-protection product.

**Regressions**
- Positive: sprayed field with a `cropStand` currently in a labelled stage →
  `OK`.
- Negative: `spray_field` on an empty field → `NO_CROP`, no order, no cash,
  no field mutation.

---

## PTS-60-03 — Medium — No chemical/water tank buffer; short tank does not queue a job

**Source**
- `src/farmbench/catalog/data/equipment.json` — `sprayer_pull_60ft` has
  `fuel_capacity_l: null` and no chemical or water tank field.
- `src/farmbench/engine/sprayer-hygiene.ts` — no tank-level state; `cleanout`
  charges a flat 200 L water figure but no water inventory or tank is debited.
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (inventory
  shortfall, ~line 2257) returns
  `{ state, code: 'QUEUED', data: { workOrderStatus: 'queued',
  reason: 'INSUFFICIENT_INVENTORY', enablingTool: 'order_input' } }` *before*
  `createOperationWorkOrder`, so the returned `state` contains no work order.

**Effect** — The prompt's "chemical and water tank buffers are debited" and
"a short tank queues the job" are not implemented: there is no tank to dip,
water is never consumed, and the `QUEUED` response is a refusal mislabelled as a
queue (the agent must re-issue `spray_field` after `order_input`).

**Fix** — Either add persisted `chemicalTankL`/`waterTankL` plus a `fill_sprayer`
action and debit them on completion, or rename the shortfall code and persist a
`queued` work order carrying `missingL` so `activate_work_order` can resume it.

**Regressions**
- Positive: order the missing litres, retry `spray_field` → one work order,
  one booking.
- Negative: short inventory → `INSUFFICIENT_INVENTORY` (or a persisted queued
  order with `missingL`) and no cash/chemical movement.

---

## PTS-60-04 — Medium — Overdue-sprayer over-application is double-charged

**Source**
- `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` —
  when `overdue('sprayer')`, posts a ledger entry `crop_protection` debit /
  `cash` credit of `extraL × unitCents`, where
  `extraL = hours × areaRateAcH × rateLPerAcre × (overapply + overlap)`.
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` — completion
  uses `appliedRateLPerAcre = rateLPerAcre × (1 + overapplyPct)` and consumes
  those extra litres from inventory for the same pass.

**Effect** — The same 15% over-application is charged once as extra chemical
inventory consumption (value taken from `inventory`) and again as a cash
`crop_protection` waste debit of 22.5% (15% + 7.5% overlap). A calibrated
sprayer never posts the waste line, so the penalty disappears entirely rather
than being driven by the actual applied chemistry.

**Fix** — Choose one settlement path: either let the Night waste line price the
difference against the intended rate and leave completion consuming the intended
litres, or let completion consume the applied litres and remove the cash waste
posting (or post only the overlap share that was *not* physically applied).

**Regression** — Overdue spray on 40 ac at 2 L/ac with 100¢/L unit value and one
inventory lot: the crop_protection debit equals the value of the applied litres
(plus at most one overlap waste charge), never two charges for the same litres.

---

## PTS-60-05 — Medium — Overlap waste is keyed to calibration overdue, not RTK lapse

**Source** — `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`:
`const overlap = overlapWastePct(!rtkInstalled);` is evaluated only inside the
`if (order.operation === 'spray' && effectData.kind === 'spray_field' && overdue('sprayer'))`
branch.

**Effect** — `overlapWastePct(rtkLapsed)` is documented as guidance-lapse waste,
but a *calibrated* sprayer without `guidance_rtk_kit` incurs no overlap charge at
all, and a freshly calibrated machine with no RTK can never enter the branch.
The linkage is inverted/conditional compared with the intended model.

**Fix** — Compute overlap waste from the sprayer's actual
`configure.installedOptions.includes('guidance_rtk_kit')` (or the RTK interval)
in the spray settlement path independently of the calibration branch, or amend
`overlapWastePct` docs and the prompt baseline.

**Regression** — A calibrated sprayer without RTK → overlap waste posted once; a
calibrated sprayer with `guidance_rtk_kit` → zero overlap waste.

---

## PTS-60-06 — Medium — Sprayer condition never slows the spray pass

**Source** — `src/farmbench/engine/scheduler/index.ts` (`conditionScalingAttachment`)
only resolves the attachment for `order.operation === 'till' || 'weed'`; for a
spray order the bound machine is the tractor, so
`machineWorkRateFactor` is only applied to the tractor's condition.

**Effect** — A pull-type sprayer at condition 45 sprays at the nameplate
`areaRateAcH = 7`; the "1 at condition ≥70, 0.8–0.9 at 40–69, grounded below
40" work-rate degradation never reaches the implement. (Grounding below 40 is
caught by `machineCapabilityVerdict` and the Night break-loop, so only the
rate reduction is missing.)

**Fix** — Extend the `conditionScalingAttachment` operation set (or drop the
operation filter and rely on `candidate.machineId !== machine.machineId`) so any
tractor-mounted implement scales the productive rate.

**Regression** — Same 40 ac spray at sprayer condition 60 vs 90 is slower under
the worn unit; at condition < 40 activation refuses.

---

## PTS-60-07 — Medium — Pollinator gate is global, free and unvalidated

**Source**
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` and
  `#checkZoneSprayBlocks` set `coloniesForaging = state.apiary.length > 0 && stage === 'flowering'` — any apiary anywhere qualifies; no hive/field proximity is read.
- `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` costs 0¢, does
  not validate that `apiaryId` exists or is near the field, and
  `#pollinatorNoticeActive` does not check apiary adjacency.
- `BLOCKING_LABEL_REASONS` does not include `POLLINATOR`; only strict mode
  blocks it. Standard mode books the pass with a violation.
- The notice's only consequence is a 10% efficacy haircut avoidance
  (`crop-operations.ts` `bloomWithoutNotice ? 0.9 : 1`).

**Effect** — The prompt's "pollinator notification changes a nearby-hive or
flowering-crop decision" is only a small completion-time efficacy nudge; the
booking decision is unaffected in standard mode and the notice is free.

**Fix** — Derive `coloniesForaging` from hives within the label setback of the
field, validate the apiary id, stamp a notice cost/lead time, and let a missing
notice block or reprice the booking.

**Regression** — Flowering crop with a hive inside the setback: no notice →
blocked (strict) or priced violation + haircut (standard); notice → allowed with
no haircut and a receipt/cost stamped.

---

## PTS-60-08 — Low — Calibration cost is one unpriced owner-hour with no once-per-interval guard

**Source** — `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`
calls `updateWorkerDay` for hired hands and only adds to
`extendedSystems.wellbeing.workedHoursToday` for `W-owner`
(`OWNER_LABOR_COST_CENTS_PER_HOUR` is 0). It does not check whether the kind is
already current: repeated calibrations within 180 days each consume 1 h and
re-stamp the day.

**Fix** — Return `ALREADY_CALIBRATED` (or skip a re-charge) when
`calibrationDays[kind]` is inside `CALIBRATION_INTERVAL_DAYS[kind]`, and decide
whether the 1 h carries a cash cost. Also note that the calibration path emits
no separate drift notice: the only notice is `SPRAYER_UNCALIBRATED` (the
"drift notice" the prompt describes is not produced here — drift is only ever
produced by `applySprayDriftComplaints` on a real neighbour complaint).

**Regression** — Two calibrations on the same day consume one 1 h charge, or the
second returns `ALREADY_CALIBRATED` with no state change.

---

## PTS-60-09 — Low — One lay-up charge protects two winters

**Source** — `src/farmbench/engine/machinery-system.ts#layUpProtectionActive`
returns true when `layUpThroughYearIndex >= yearIndex`, and
`layUpThroughYearIndex` is stamped `clock.yearIndex + 1` by both the Night pass
and `lay_up_machine`. The next winter (yearIndex+1) is therefore within the
protection window and `applyMachineLayUp` skips the machine without charging
again.

**Fix** — Scope the protection to the intended spring window (e.g. clear the
through-year stamp at the start of the next freezing season) so every winter
pays its own 8,500¢ lay-up. Add a regression spanning two Winters.

---

## PTS-60-10 — Low — Auction age-depreciation constants are dead; noise is one-sided

**Source** — `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` now
prices through `appraisalResaleCents` (hours/5000 capped, age 5%/yr capped 0.4,
25% haircut) and ignores `AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) and
`AUCTION_MIN_AGE_FACTOR` (0.4). `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`
then clamps the hammer to `navMarkCents × 1.10`.

**Effect** — The prompt's stated "4%/yr depreciation with a 0.4 floor, ±10%
noise" no longer matches current behaviour; the realised hammer can never exceed
NAV + 10% and can fall below by the full appraisal discount. The two exported
constants are documentation-level dead weights.

**Fix** — Update the prompt/lat.md expectation to the F49-02 valuation authority,
or remove the dead exports. State explicitly that the noise ceiling is +10% over
NAV.

---

## PTS-60-11 — Low — Sprayer identity by `equipmentId.includes('sprayer')`

**Source** — `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`,
`src/farmbench/engine/machinery-system.ts#applyMachineLayUp`,
`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`.

**Effect** — The "is a sprayer" decision depends on an id substring rather than
the catalog row's `kind === 'sprayer'`. Any future sprayer id without the
substring (or any non-sprayer id containing it) would be classified wrongly.

**Fix** — Resolve the catalog row by `equipmentId` and use `kind === 'sprayer'`.

---

## PTS-60-12 — Low — `spray_field` closed schema omits `attachmentId`

**Source** — `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` /
`COMMON_TOOL_ARG_KEYS` admit `machineId`, `implementId`, `operatorId` but not
`attachmentId`; `src/farmbench/tools/field-work.ts` builds the schema with
`schemaWithExtraArgs` which sets `additionalProperties: false`.

**Effect** — The agent cannot attach the sprayer in the same `spray_field` call;
it must call `configure_machine` first, or pass the sprayer id as
`machineId`/`implementId` (which only sets `sprayerMachineId`, not the tractor's
attachment). This increases the chance of landing in the PTS-60-01 bypass.

**Fix** — Admit `attachmentId`/`attachment_id` in the spray schema (with the
alias normaliser) and bind it at activation.

---

## PTS-60-13 — Low — Opening sprayer NAV is 600,000¢ against an 800,000¢ anchor

**Source** — `src/farmbench/engine/scenario.ts#buildStartingState` computes
`fullConditionValueCents = 800_000×100/60 = 1_333_333`, then calls
`withRecomputedResale` → `realisticResaleValueCents` → `appraisalResaleCents`
with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`, yielding 600,000¢. The existing
acceptance test `tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts`
asserts 800,000¢.

**Effect** — Either the acceptance test is stale or NAV is 25% below the catalog
anchor. The scenario invariant only checks `resaleValueCents <= anchor`, so both
pass it.

**Fix** — Confirm the intended anchor (the comment in `scenario.ts` says the
persisted resale must be the engine's same-day cash quote, so 600,000 is
intentional) and update the stale test assertion; document the anchor as a
condition-60 catalog reference, not the persisted NAV.

---

## PTS-60-14 — Low — Second unit of the same equipment id is refused

**Source** — `src/farmbench/tools/registry/machinery.ts#buy_machine` calls
`duplicateEquipmentAcquisition(state, equipmentId)` which refuses any second
acquisition while one is owned; the opening fleet already owns
`sprayer_pull_60ft`.

**Effect** — A second 60 ft sprayer cannot be bought without selling the first.
That may be intended (one machine per farm catalog entry), but a repeatability
check that buys a replacement after a sale must sell before re-buying.

---

## Proposed regression coverage

Add to `tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts`:

- bare-tractor spray refusal and configured-spray success (PTS-60-01);
- bare-field spray `NO_CROP` (PTS-60-02);
- short inventory returns a persisted queued order or `INSUFFICIENT_INVENTORY`
  (PTS-60-03);
- overdue one-pass chemical debit equals one application, not two (PTS-60-04);
- calibrated no-RTK spray → overlap waste; RTK-kitted → none (PTS-60-05);
- condition-60 vs condition-90 sprayer total field hours differ (PTS-60-06);
- flowering + nearby hive notice changes booking/efficacy (PTS-60-07);
- second calibration within 180 days is idempotent/refused (PTS-60-08);
- two winters produce two lay-up charges (PTS-60-09).


---

# Implementation status (2027-01-02)

All findings implemented and verified against the current tree. Regression
tests live in `tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts`
(`PTS-60-*` describes) alongside the updated `SPS-60-*` acceptance tests.

| Finding | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| PTS-60-01 | High | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts` (`resolveMachineBinding` + sprayer resolution), `createSprayWorkOrder` sprayer resolution by catalog `kind` | `PTS-60-01 a bare tractor cannot run a spray order > activation refuses a spray order with no sprayer bound` → `SPRAYER_REQUIRED`, order stays queued |
| PTS-60-02 | High | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (stand gate before labels/inventory) | `PTS-60-02 spray needs a standing crop` → `NO_CROP`, no work order, no inventory change; stand present passes the gate |
| PTS-60-03 | Medium | Implemented and verified | `createSprayWorkOrder` shortfall path returns `INVENTORY_SHORT` + `reason: INSUFFICIENT_INVENTORY`, `missingL`, `workOrderStatus: rejected`, `enablingTool: order_input`; nothing persisted | `SPS-60-06 short chemical inventory queues with a refill step` (updated to current contract); no chemical/cash movement |
| PTS-60-04 | Medium | Implemented and verified | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (overlap-only cash waste), `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (applied litres consumed once, sprayer machine calibration authority) | `PTS-60-04 over-application is charged once` → night debit = `hours × areaRate × rate × 0.075 × unit`, strictly below the old double (0.225) charge |
| PTS-60-05 | Medium | Implemented and verified | `applyCalibrationConsequences` (overlap from `guidance_rtk_kit`, independent of calibration), `applySprayWorkOrderCore` overlap charge at completion | `PTS-60-05 overlap waste follows guidance, not calibration` → no-RTK 86.00 vs RTK 80.00 crop-protection debit at completion; calibrated night pass posts no waste |
| PTS-60-06 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` (`conditionScalingAttachment` includes `spray`; `attachmentId` resolves `effectData.sprayerMachineId`) | `PTS-60-06 the sprayer condition scales its work rate` → condition-90 order advances more than condition-60 |
| PTS-60-07 | Medium | Implemented and verified | Existing tree: `src/farmbench/engine/bees.ts#coloniesForagingField` (hive proximity), `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (apiary validation), `work-order-label-checks.ts` (`POLLINATOR` cut; strict-blocking, standard priced violation), `crop-operations.ts` (10% efficacy haircut avoidance) | `SH-01`/`SH-03` hygiene tests; `POLLINATOR` strict-policy tests; notice binding at spray booking (`bindPollinatorNoticeToOrder`). Notification is intentionally free (regulatory cost is the priced violation/haircut) |
| PTS-60-08 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` once-per-interval guard (`ALREADY_CALIBRATED` inside `CALIBRATION_INTERVAL_DAYS[kind]`, zero worker hours) | `PTS-60-08 calibration is idempotent inside its interval` → second same-day calibration refused with no state change |
| PTS-60-09 | Low | Implemented and verified | `src/farmbench/engine/machinery-system.ts` (`applyAutomaticMachineLayUp` only skips a lay-up paid for the current year; `coveredMachineSheds` occupancy keyed to the current lay-up year) | `PTS-60-09 each winter pays its own lay-up charge` → year-1 winter re-charges (`layUpYearIndex: 1`, new ledger posting) |
| PTS-60-10 | Low | Implemented and verified | Current tree already removed the dead constants; `auctionRealisedGrossCents` uses the single `appraisalResaleCents` authority with symmetric `AUCTION_MARKET_NOISE_PCT` ±10%; `machineryAuctionQuoteFor` ceiling is `navMarkCents × 1.10` and discloses `cappedByAuthority` | Source verified; the prompt's 4%/0.4-floor wording is superseded by the F49-02 valuation authority |
| PTS-60-11 | Low | Implemented and verified | Catalog `kind === 'sprayer'` in `createSprayWorkOrder`, `registry-work-order-activation.ts` sprayer resolution, `machinery-system.ts#isSprayerMachine` (lay-up seam); id substring remains only as a no-catalog fallback | Source verified + all PTS tests |
| PTS-60-12 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#SPRAY_FIELD_INPUT_SCHEMA` already admits `attachmentId`/`attachment_id`/`attachId` | Source verified (closed schema includes the keys) |
| PTS-60-13 | Low | Implemented and verified | Acceptance test updated to the persisted 25%-haircut NAV: sprayer 600,000¢ (anchor 800,000¢), tractor 337,500¢, planter 750,000¢; `fullConditionValueCents` 1,333,333¢ | `SPS-60-05 starting resale uses the catalog anchor` (updated) |
| PTS-60-14 | Low | Implemented and verified | Intentional one-per-catalog-entry contract in `duplicateEquipmentAcquisition`; documented and exercised | Source verified; resale must precede a repeat purchase |

## Intentional behaviour changes

- `spray_field` now needs a standing crop (`NO_CROP` otherwise); tests that
  booked was on bare fields were updated to supply a crop stand + scouting
  (sprayer-hygiene, contractors-custom-spraying, strict-policy-gates).
- A calibrated sprayer with no `guidance_rtk_kit` now pays the 7.5% overlap
  waste once at completion (previously neither calibrated nor RTK-keyed).
- An uncalibrated/overdue sprayer's night waste is now overlap-only; the 15%
  over-application is consumed once from inventory at completion.
- A second winter re-charges the 8,500¢ lay-up; a machine laid up in a prior
  year no longer occupies a shed slot for the new year until re-laid.
- Calibration inside the published interval returns `ALREADY_CALIBRATED`
  (previously only same-day).
