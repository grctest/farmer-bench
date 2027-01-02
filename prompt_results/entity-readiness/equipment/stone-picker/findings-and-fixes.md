# Findings and fixes

Re-derived 2026-12-29 from current source for
`prompts/plan-prompt/equipment-23-stone-picker.md`. All findings are
**source-verified**; no runtime probe was performed.

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Stone-pick `areaRateAcH` frozen from creation-time guess; default create-then-activate path runs far faster than the picker's 3 ac/h |
| F-02 | Medium | Tractor-mounted picker condition does not scale work rate (only `till`/`weed` do) |
| F-03 | Medium | Stone affects `potatoFieldCureForecast` grade but not the settled potato grade (STONE-01) |
| F-04 | Low | Three exported auction depreciation constants are dead; live age law differs |
| F-05 | Low | Leased-machine sale/auction refusals point at `terminate_lease` (land-only) |
| F-06 | Low | `working_speed_kph` is null; 3 ac/h is a hard catalog override |

---

## F-01 (High) — Stone-pick work rate is frozen from the creation-time machine guess

**Where:** `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity`
called from `#createOperationWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`.

**What happens:** `createOperationWorkOrder` builds `plan.areaRateAcH` at order
creation. It only finds the picker's catalog row if the caller passed
`machineId`/`attachmentId` or the tractor already has the picker stamped. The
generic create path (`start_work_order {operation:'stone_pick', fieldId}` — the
web action catalog's `stone-pick` entry) leaves `implementRow` undefined and
falls back to 6 m width × 6 km/h × 0.8 efficiency → `6*6*0.8/10*2.471 ≈ 7.12
ac/h`. `activateOperationWorkOrder` binds the picker but never recomputes
`areaRateAcH` (it only uses it for the fuel pre-flight). So the pass runs ~2.4×
faster, with ~2.4× less fuel/wear, than the catalog picker.

**Fix:** In `activateOperationWorkOrder`, after `resolveMachineBinding` resolves
`binding.attachmentEquipmentId` (or the bound machine row), recompute the order's
`areaRateAcH` from the resolved catalog row (extract
`planOperationCapacity`/`publishedRate` into a shared helper), and refuse or
annotate when the catalog has no row. Alternatively require the implement at
order creation. Add a `recomputedRate` field to the activation response.

**Positive regression:** create the stone-pick order with only `{operation,
fieldId}`, activate with the 75 hp tractor + picker attachment, and assert the
order's `areaRateAcH === 3` and the completion tick scales to 3 ac/h.
**Negative regression:** activate the same order with a wrong implement/too
small tractor and assert it is refused rather than running at 7.1 ac/h; assert
an order already carrying `areaRateAcH = 3` is not double-rescaled.

---

## F-02 (Medium) — Picker condition does not scale the stone-pick work rate

**Where:** `src/farmbench/engine/scheduler/index.ts` (`conditionScalingAttachment`,
`order.operation === 'till' || order.operation === 'weed'`).

**What happens:** a tractor-mounted picker at condition 40–69 does not slow the
pass; only `machineWorkRateFactor(tractor.condition)` applies. The picker's
condition still affects grounding (<40), breakdown hazard and repair, so the
gap is the 40–69 band's promised 0.8–0.9 factor for the working implement.

**Fix:** include all tractor-mounted work-operation attachments in the
condition-scaling set (at minimum `stone_pick`, ideally the shared mounted set
used by `machineCapabilityVerdict`), multiplying the rate by
`machineWorkRateFactor(attachment.condition)` once and avoiding double-scaling
when the attachment equals the power unit.

**Positive regression:** with the picker at condition 55 and tractor at 100,
assert a 3 ac/h order progresses at 3 × 0.85 = 2.55 ac/h.
**Negative regression:** assert the factor is not applied twice for a
self-propelled machine and that a fresh (100) picker yields a 1.0 factor.

---

## F-03 (Medium) — Potato stone: forecast grade and settled grade disagree (STONE-01)

**Where:** `src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast`
(observation path) vs `harvestQualityOverlay` -> `potatoCureOutcome` (settlement
path, also `crop-quality.ts`).

**What happens:** `potatoFieldCureForecast` adds `stone*2` days delay and
`stone*0.05` to blight pressure and subtracts `stone*0.05` from cumulative
quality. The settled potato grade path calls `potatoCureOutcome` with the
persisted blight/cumulative/delay values and no stone terms. Stone only enters
settlement as quantity dockage (`stoneBruiseDockagePct`) and value
`gradingFactor` (`stoneQualityFactor`). The observation can therefore predict a
downgrade (e.g. sample) that settlement never applies.

**Fix:** resolve one authority: either feed the stone-adjusted
delay/blight/cumulative values into the settled `potatoCureOutcome` (reusing the
same adjustment helper as the forecast) or drop the stone terms from the
forecast so the readout equals settlement. Add a parity test.

**Positive regression:** with `stoneLoad: 3`, assert
`potatoFieldCureForecast(...).predictedGrade` equals the grade the harvest
settlement assigns for the same field/stand.
**Negative regression:** with `stoneLoad: 0`, both paths return the unchanged
grade; stone picking from 3→2 changes only the dockage/grading value, never an
unrelated grade.

---

## F-04 (Low) — Dead auction depreciation constants

**Where:** `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR`,
`#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_HOURS_SCALE`.

**What happens:** they are exported with values 0.04 / 0.4 / 4000 but have zero
consumers in `src/`; `auctionRealisedGrossCents` delegates to
`appraisalResaleCents` in `src/farmbench/engine/transaction-friction.ts`, which
uses `wear = min(0.6, engineHours/5000)` and `aging = min(0.4, ageYears*0.05)`
plus a 25% haircut. The prompt's "4%/year with a 0.4 floor" describes dead
metadata.

**Fix:** either wire the constants into `appraisalResaleCents` (and use them in
`auctionRealisedGrossCents`) or remove them and align any documentation that
quotes them. Prefer one authority (the transaction-friction helper) and delete
the duplicates.

**Positive regression:** assert a 10-year-old, 0-hour machine reaches the
documented age floor and that the constant used is the one printed in docs.
**Negative regression:** assert the auction hammer for a fresh machine is not
reduced by the age term and the dead constants are not silently reintroduced.

---

## F-05 (Low) — Leased-machine refusal points to a land-only tool

**Where:** `src/farmbench/tools/registry/machinery.ts` (`sell_machine`),
`src/farmbench/tools/registry/machinery-auction.ts` (`list_machine_auction`,
`relist_machine_auction`) set `enablingTool: 'terminate_lease'` for
`LEASED_MACHINE`.

**What happens:** `terminate_lease` in
`src/farmbench/tools/registry/leases.ts#leasesToolEntries` looks up
`state.leases.agreements`; a machinery lease has no agreement record and will
return `UNKNOWN_LEASE`. There is no early machinery-lease termination tool; the
real path is waiting for `leaseExpiryDay` and `repossessExpiredLeases`.

**Fix:** change the enabling hint to the real recovery (e.g. `get_machinery_status`
with the lease expiry, or omit/advisory text), or implement a machinery lease
termination action that releases the asset and remaining scheduled payments.

**Positive regression:** calling `sell_machine` on a leased machine returns
`LEASED_MACHINE` with a hint that resolves to a valid tool for machinery.
**Negative regression:** the hint must not be a tool that returns `UNKNOWN_LEASE`
for every machinery lease; the leased machine must still be un-sellable.

---

## F-06 (Low) — The 3 ac/h is not derived from width × speed

**Where:** `src/farmbench/catalog/data/equipment.json` (`stone_picker`:
`working_width_m: 2.4`, `working_speed_kph: null`, `acres_per_hour: 3`);
`src/farmbench/tools/registry-work-orders.ts#planOperationCapacity`.

**What happens:** `planOperationCapacity` uses `acres_per_hour` directly when
present and only uses `working_width_m`/`working_speed_kph` for the fallback
plan (speed defaults to 6 km/h). The bare 2.4 m at 6 km/h × 0.8 gives ~2.85
ac/h, so the catalog's 3 is a rounded override; publishing a `working_speed_kph`
would make the row internally consistent and let the rate be derived.

**Fix:** publish `working_speed_kph` for `stone_picker` (≈ 6.3 km/h to yield 3
ac/h at 0.8 efficiency) or document that `acres_per_hour` is an authoritative
override and drop the "derived from width and speed" claim.

**Positive regression:** assert the catalog-implied rate equals the published
3 ac/h within rounding when speed is set.
**Negative regression:** assert `planOperationCapacity` still rejects a
caller-supplied `implementWidthM` when the catalog row wins and echoes it as
`ignoredArgs`.

---

## Closed / verified-resolved (not open)

- COMMON-06 (`recommendationId` in `buy_machine` schema) — present via
  `DEALER_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`.
- COMMON-08 (`lay_up_machine`) — provider-visible with explicit refusal codes
  and one 8,500¢ post.
- Post-invoke invariants — `runner/dispatcher.ts` runs `assertStateInvariants`.
- Odometer on every phase — `applyMachineOdometer` runs outside the Night guard.
- `BELOW_STONE_CEILING` refusal — present in `createOperationWorkOrder`.
- Prior report's "unexported symbol" findings (F-01..F-05 referencing
  `applyMachineLayUp`, `runScheduledMaintenance`, `applyCalibrationConsequences`,
  `lay_up_machine`, `applyMachineOdometer`) — not defects: those helpers are
  internal tick functions invoked live by `createMachinerySystem`, and
  `lay_up_machine` is a tool name, not an exported symbol requirement.

---

## Implementation status (2026-12-29, runtime-verified)

All six open findings were implemented and verified with targeted Bun tests
(`tests/unit/entity-readiness/equipment-stone-picker-impl.test.ts`, 13/13
passing). Shared-file edits were re-read before applying; no other worker's
changes were reverted.

| Id | Status | Files changed | Verification |
|---|---|---|---|
| F-01 | IMPLEMENTED | `src/farmbench/tools/registry-work-order-activation.ts` | `bun test tests/unit/entity-readiness/equipment-stone-picker-impl.test.ts` — create-then-activate lands on 3 ac/h (`recomputedRateAcH: 3`), pre-bound order stays 3 (not re-scaled), bare tractor refused `IMPLEMENT_INCOMPATIBLE` |
| F-02 | IMPLEMENTED | `src/farmbench/engine/scheduler/index.ts` | same file — condition-55 picker cuts the pass vs condition 100; worn-tractor == worn-picker factor (single application) |
| F-03 | IMPLEMENTED | `src/farmbench/engine/crop-quality.ts` | `potatoFieldCureForecast` now shares `potatoStoneAdjustedCure` + `potatoBruiseCeilingFromPct` with `harvestQualityOverlay`; stone-3 field forecasts `US No. 2` == settled grade, stone-0 both `US No. 1` |
| F-04 | ALREADY FIXED | (none; verified) | `grep AUCTION_AGE_DEPRECIATION_PER_YEAR\|AUCTION_MIN_AGE_FACTOR\|AUCTION_HOURS_SCALE src/farmbench/engine/machinery.ts` empty; `appraisalAgePct(10) === 0.4` and 10y/0h resale = 450,000¢ |
| F-05 | IMPLEMENTED | `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-auction.ts` | `sell_machine`, `list_machine_auction`, `relist_machine_auction` `LEASED_MACHINE` hints now `get_machinery_status` (never land-only `terminate_lease`) |
| F-06 | IMPLEMENTED | `src/farmbench/catalog/data/equipment.json` | `stone_picker.working_speed_kph = 6.3`; `areaRateAcHFor(2.4, 6.3)` ≈ 3.0 = published `acres_per_hour`; caller width still ignored |

### Commands run

- `bun test tests/unit/entity-readiness/equipment-stone-picker-impl.test.ts` → 13 pass, 0 fail
- `bun test tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts tests/unit/entity-readiness/crops-potato-impl.test.ts` → 38 pass, 0 fail
- `bun test tests/unit/entity-readiness/equipment-stone-picker.test.ts` → 19 pass, 5 fail; the 5 failures (SP-04 lay-up, SP-05 service cost, SP-08 cold-start alert, SP-09 condition-40 wear, SP-11 factory-option schema) pre-date this pass and belong to other shared-file work; unchanged by these edits
- `bun test tests/unit/engine/enh-slice-06b.test.ts tests/unit/equipfixes-gates.test.ts tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` → 49 pass, 2 fail (dealer auction preview/calibration assertions pre-date this pass, unrelated to these six changes)

### Out-of-scope observations

- `tests/unit/entity-readiness/equipment-stone-picker.test.ts` SP-04/05/08/09/11 were already red before this pass (shared machinery/schema code owned by other workers).
- `contractors-equipment-dealer.test.ts` auction preview mismatch (expected 532332, got 332708) is untouched by these findings.
