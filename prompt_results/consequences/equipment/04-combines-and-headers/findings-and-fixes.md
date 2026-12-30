# Findings and fixes

Re-derived from current source on 2026-12-28. Evidence class is `source-verified`
unless noted. No runtime probe was run.

## Resolved since prior audit

The prior report recorded two findings that were purely about export status:

| Prior id | Prior finding | Current disposition |
|---|---|---|
| F-01 (prior) | `src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger` present but not exported | **Resolved — not a functional gap.** `postHarvestLedger` is an internal helper called by `applyHarvestCompletion` (line 1733). It remains intentionally unexported; no external consumer is required. Current evidence: `applyHarvestCompletion` → `postHarvestLedger` posts rock/stone damage to `repairs`/`cash` and returns the machinery/ledger update. |
| F-02 (prior) | `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition` present but not exported | **Resolved — not a functional gap.** `rollMachineFireIgnition` is an internal helper called by `createMachinerySystem` (line 315). The fire path is live: `rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss` (line 715) → `settleMachineFireCleanupsAtNight` (via `advanceIncidentsNight` in `labor-system.ts:563`). |

## Current findings

### Critical

None found.

### High

| Id | Finding | Exact source | Fix |
|---|---|---|---|
| F-01 | **Rock-trap engagement is unreachable from any public tool.** `RockTrapState.engaged` (`engine/state/foundation-seams.ts#RockTrapState`) has no writer in `src/`. `WorkOrderEffectData.rockTrapEngaged` (`scheduler/work-orders.ts:237`) is read by `applyHarvestCompletion` (`crop-completion-harvest.ts:1142`) but no tool sets it, and the scheduler's call to `applyCropWorkOrderCompletion` (`scheduler/index.ts:2706`) omits the optional `rockTrapEngaged` argument. Because `rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged ?? false` resolves `false`, every stony harvest takes 25,000c + 2-day downtime and the "engaged trap shrugs rock" branch is dead. | `engine/machinery-system.ts:247` (`workingHeaderMachineId` is unrelated); `engine/crop-completion-harvest.ts:1137-1152`; `engine/harvest.ts:542` (`rockIngestionOutcome`); `engine/state/land-state.ts:78`; `tools/registry-work-orders.ts` (no `rockTrapEngaged` forwarding) | Add a public purchased/inspected rock-trap action (e.g. extend `configure_machine` with `rockTrapEngaged` or add `manage_machinery` `action=fit_rock_trap`) that stamps `machine.rockTrap.engaged` and charges a documented part/labour cost. Keep the existing read chain so `applyHarvestCompletion` honors it. |

**Regressions for F-01**
- Positive: with the new action, `rockTrap.engaged === true` → `rockIngestionOutcome({trapEngaged:true, rockPresent:true})` returns `{damageCostCents:0, downtimeDays:0}`; combine stays serviceable; no repairs posting.
- Negative: without it (current), same fixture → 25,000c `repairs` debit, `outOfService` + `readyTick` +2 days, `rockIngestionDowntimeDays: 2` on the lot report.

### Medium

| Id | Finding | Exact source | Fix |
|---|---|---|---|
| F-02 | **Grain-path cleanout has zero live callers.** `recordGrainPathCleanout` and `grainPathCleanoutMetFor` are exported but never called outside `harvest.ts`; `applyHarvestCompletion` never passes `grainPathCleanoutMet`, so `harvestToInventory`'s cleanout branch (`effectiveProgrammeId` drops the programme claim when `grainPathCleanoutMet === false`) is never exercised. Prior-crop residue contamination and specialty cleanout time are therefore modelled in names only. | `engine/harvest.ts:736`, `#grainPathCleanoutMetFor:799`; `engine/crop-completion-harvest.ts:1492-1520`; `engine/harvest.ts:917` (comment noting it is not wired) | Add a paid `clean_grain_path` routine (e.g. a `clean_implement` subtype or `manage_machinery` action) that records a `GrainPathCleanoutRecord` with `GRAIN_PATH_CLEANOUT_HOURS_REQUIRED`; in `applyHarvestCompletion`, compute `grainPathCleanoutMetFor(records, machineId, clock)` and pass it (with `grainPathCleanoutHoursLogged`) into `harvestToInventory`, so an unverified specialty cut loses the programme and a verified one keeps it. |
| F-03 | **Calibration overdue has no pre-harvest observation alert.** `environmentalReadinessAlerts` has no calibration branch (`observe-alerts.ts`); `get_machinery_status` publishes `calibration.overdueKinds` only on demand. `COMBINE_UNCALIBRATED` is first emitted inside `applyCombineLoss` (machinery-system.ts) after the harvest lot has already been charged the 2% base loss. | `engine/observe-alerts.ts#environmentalReadinessAlerts`; `engine/machinery-system.ts#applyCombineLoss`; `tools/registry/machinery.ts#get_machinery_status` | Add an observation alert (and deadline-wall row) for an overdue `combine`/`tyres` stamp on a delivered workable combine/header with `enablingTool: 'calibrate_equipment'` and `dueDay`/`overdueDays`. |
| F-04 | **Configured-but-unnamed header is not worn or broken.** `workingHeaderMachineId` only reads `order.effectData.headerId`/`order.configuredHeaderId` (`machinery-system.ts:251-257`), while `machineCapabilityVerdict` also reads `machine.headerId`/`machine.configure?.headerId` (`machine-capability.ts:220-230`). A combine whose header was set by `configure_machine` can harvest without the header record accruing hours, wear or breakage. | `engine/machinery-system.ts:247`; `engine/scheduler/machine-capability.ts:220`; `tools/registry/machinery-configure.ts:705/715` | Make `workingHeaderMachineId` fall back to the asset's stamped `headerId`/`configure?.headerId` (or write `configuredHeaderId` at activation from the stamped header) so the capability gate and wear path read the same binding. |

**Regressions for F-02/F-03/F-04**
- F-02 positive: record cleanout covering all stages within 30 days → `grainPathCleanoutMetFor` true → lot keeps `programmeId`; negative: stale/missing cleanout → programme dropped at `harvestToInventory` and a cleanout alert names the cleaning tool.
- F-03 positive: overdue combine calibration at day N raises an alert with `enablingTool: 'calibrate_equipment'` before harvest; negative: fresh stamp raises none.
- F-04 positive: configured header named on the harvest order accrues the order hours and can break; negative: current behaviour (header configured only) → header `engineHours`/`condition` unchanged while capability passes.

### Low

| Id | Finding | Exact source | Fix |
|---|---|---|---|
| F-05 | **Two divergent combine-loss formulas.** `harvest.ts#combineLossFromSettings` (completion settlement) and `machinery.ts#combineRotorLossPct`/`crackedGrainDockPct` (Night fallback `applyCombineLoss`) use different thresholds, bases and caps (2%/12% vs 0/25%/50%). The Night fallback is normally skipped because completion stamps `combineLossApplied`, so the divergence is latent but a nonstandard lot mint could price differently. | `engine/harvest.ts:406`; `engine/machinery.ts:1799/1828`; `engine/machinery-system.ts#applyCombineLoss` | Have `applyCombineLoss` call `combineLossFromSettings` (single authority with the same settings mapping) and remove the parallel `combineRotorLossPct`/`crackedGrainDockPct` path, or assert equality in a contract test. |
| F-06 | **`headerMismatchAtOrder` predicate is vacuous live.** The caller passes `compatibleHeaderIds` = every catalog machine id (`registry-work-order-harvest.ts:399-402`) and `machineHeaderId: undefined`, so its compatibility and machine-match tests always pass; the actual refusal is the earlier `headerCompatibilityForCrop` check. | `engine/harvest.ts#headerMismatchAtOrder:584`; `tools/registry-work-order-harvest.ts:403-417` | Pass the crop-scoped header ids and the combine's configured header id so the helper carries the real decision (defence in depth) and a future caller cannot skip the earlier check. |
| F-07 | **Rock/stone repair postings in `postHarvestLedger` are not once-keyed.** Unlike `hasCombineLossApplied`, `postHarvestLedger` has no order-level once-stamp; the dispatcher completes an order once, but a direct replay of `applyCropWorkOrderCompletion` would double-post `repairs`/`cash`. | `engine/crop-completion-harvest.ts#postHarvestLedger:552` | Key the rock/stone repair posting by `order.id` (e.g. `rock-repair:<orderId>`) via `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`. |

**Regressions for F-05/F-06/F-07**
- F-05 positive: a lot minted without the completion marker gets the same `combineLossFromSettings` values; negative: baseline settings yield 0% rotor loss at both paths.
- F-06 positive: a wrong crop header is refused at order creation with `IMPLEMENT_INCOMPATIBLE`; negative: a scoped header (soybean vs corn header) passes.
- F-07 positive: replaying completion does not increase the `repairs` balance; negative: first call still posts exactly 25,000c + stone roll.

## Test artifact status (committed-artifact, not executed)

Existing committed tests support much of the above: `tests/unit/entity-readiness/equipment-combine-class7.test.ts`,
`...combine-class9.test.ts`, `...grain-header-20ft.test.ts`, `...corn-header-8row.test.ts`,
`tests/unit/engine/enh-combine-unload.test.ts`, `tests/unit/engine/machinery-09-gaps.test.ts`,
`tests/unit/w2-harvest.test.ts` and `tests/unit/engine/crop-protection-harvest-settlement.test.ts`.
No committed test was found for `headerBreakageHazard`, Night machine fire, or
`settleMachineSpills` — those remain regression gaps for a future patch.
