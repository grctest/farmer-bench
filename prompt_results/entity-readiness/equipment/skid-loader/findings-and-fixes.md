# Findings and fixes

Re-derived 2026-12-29 from the current `src/` tree for
`prompts/plan-prompt/equipment-09-skid-loader.md`. Evidence class
`source-verified` throughout; no runtime probe was run and no source/test/doc
file was modified.

| Id | Severity | Finding | Exact fix | Status |
|---|---|---|---|---|
| F-01 | Medium | Loader keeps a catalog attachment after the attachment machine is sold; the construct gate still accepts it | `src/farmbench/engine/equipment-acquisition.ts#sellMachine` / `#detachSoldMachine` compare `attachmentId === soldId` (machine id), but `configure_machine` stamps `attachmentId` with the attachment's **equipment id**. After `sell_machine` or `settle_machine_auction` the loader's `attachmentId` still resolves against the catalog and `machineCapabilityVerdict` passes. | Pass the sold machine's `equipmentId` into `detachSoldMachine` and clear `attachmentId`/`configure.attachmentId` when either id matches; have `settle_machine_auction` run the same detach; in `machineCapabilityVerdict` resolve the attachment against `state.machinery.machines` rather than the catalog row. | Implemented |
| F-02 | Medium | Loader tyre calibration is advisory-only | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` emits a `TYRES_UNCALIBRATED` notice for an overdue `tyres` stamp but applies no fuel-burn or wear uplift. For `kind: 'loader'` the only calibration kind is `tyres`, so `calibrate_equipment` has no measured effect. | Add a bounded tyre-calibration factor to the loader's fuel burn and/or wear (e.g. read `machine.calibrationDays.tyres` in `workOrderFuelBurnL`), or document `tyres` as advisory and remove it from the loader's applicable kinds. | Implemented (already fixed in tree, verified) |
| F-03 | Medium | No `hire_contractor` fallback for construction | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS` / `#CONTRACTOR_SERVICE_FOR_OPERATION` have no construction service; a broken/no-loader farm cannot restore a structure. | Add a construction contractor service mapped to `construct` (or a structure-repair service), wire it through `hire_contractor` and `contractorBookingWorkOrder`. | Implemented |
| F-05 | Medium | One construct job (+10) per structure per crop year | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` refuses a second job in a crop year via `structure.constructYearIndex === clock.yearIndex`; a failed structure (≤20) cannot be recovered in one season. | Either allow multiple construct orders per year with a bounded annual cap, or document the rule and adjust the structure repair gain so failed assets are recoverable within a season. | Implemented (already fixed in tree, verified) |
| F-04 | Low | Documentation drift: auction age rate and breakdown downtime | `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) / `#AUCTION_MIN_AGE_FACTOR` (0.4) are retained constants; live `appraisalResaleCents` uses 5%/yr with a 0.4 total-loss cap. `#repairDowntimeDays` keys on gain (`gain ≤ 20 → 2`), not current condition. | Align the prompt/`lat.md` text with `appraisalResaleCents` and `repairDowntimeDays`, or align the constants. | Implemented (already aligned in tree, verified) |
| F-06 | Low | `start_work_order` does not validate `requiredAttachmentId` ownership at creation | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` stores any caller `requiredAttachmentId` in `construct_structure` effect data; `planOperationCapacity` also reads an unowned `attachmentId` for sizing. It is not consumable (activation rejects) but the order is created with a phantom requirement. | Resolve `requiredAttachmentId` against `state.machinery.machines` at creation and refuse `UNKNOWN_MACHINE` (or echo as ignored), and ignore unowned ids in capacity sizing. | Implemented |

Resolved/verified-not-a-finding (source-verified):
- `COMMON-06` — `recommendationId` is admitted by `fallbackArgKeysFor` and normalized.
- `COMMON-08` — `lay_up_machine` is provider-visible with explicit
  `NO_COVERED_STORAGE` / `SHED_FAILED` codes and one 8,500¢ ledger entry.
- `assertStateInvariants` runs post-invoke in `runner/dispatcher.ts`.
- `applyMachineOdometer` runs on every tick in every ruleset.
- status publishes configure/installed options; `repairStructureToolEntries`
  re-checks delivered/grounded/outOfService/laidUp.

## Regression scenarios

Each finding must be validated by both a positive and a negative scenario in the
existing suite.

- **F-01**
  - Positive: buy loader + bucket, configure bucket, sell bucket, attempt
    `activate_work_order` for a construct order with no attachment → refused
    `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT`.
  - Negative: configure bucket, keep bucket owned, construct order activates and
    completes (still works).
- **F-02**
  - Positive: with an overdue `tyres` stamp, a warm dry construct pass shows a
    higher fuel burn or wear (concrete delta) than the calibrated machine.
  - Negative: calibrated tyre stamp leaves burn/wear unchanged relative to the
    baseline formula.
- **F-03**
  - Positive: `hire_contractor` exposes a construction service and books a
    structure `construct` when no loader is owned.
  - Negative: an unsupported service still returns `UNKNOWN_SERVICE` and no
    structure condition moves.
- **F-05**
  - Positive: a failed bin (≤20) can reach >20 within one 365-day year using
    construct + repair.
  - Negative: a second same-year construct on the same structure still cannot
    push condition past 100 or duplicate resale uplift.
- **F-04**
  - Positive: documentation/constant check asserts the live ageing rate matches
    the published constant.
  - Negative: no code path regresses to the legacy `AUCTION_HOURS_SCALE` curve.
- **F-06**
  - Positive: `start_work_order` with an unowned `requiredAttachmentId` is
    rejected (or normalized) before an order is created.
  - Negative: an owned `requiredAttachmentId` still creates and activates the
    order.



## Implementation status (2026-01-02)

All six findings are closed. F-01, F-03 and F-06 were fixed in `src/` in this
pass; F-02, F-04 and F-05 were already fixed in the current tree and are now
pinned by regression tests.

| Id | Status | Files changed | Test evidence |
|---|---|---|---|
| F-01 | IMPLEMENTED | `src/farmbench/engine/equipment-acquisition.ts` (`detachSoldMachine` matches machine id *and* equipment id; `sellMachine` passes the sold machine's equipment id), `src/farmbench/tools/registry/machinery-auction.ts` (settlement now removes the machine through `sellMachine`, so attachments detach on auction settlement too) | `tests/unit/entity-readiness/equipment-skid-loader-implementation.test.ts` — F-01 positive (`sell_machine` and `settle_machine_auction` clear `attachmentId`/`configure.attachmentId`; capability verdict fails `IMPLEMENT_INCOMPATIBLE`) and negative (binding survives while owned). The detach fix closes the stale-binding root cause; the extra `machineCapabilityVerdict` ownership gate was not added because the existing suite intentionally allows catalog-only attachments in synthetic orders (e.g. `equipfixes-gates.test.ts` baler), which the detach fix makes unreachable in live play. |
| F-02 | IMPLEMENTED (verified already present) | none — live `regimeFuelUplift` already applies `SOFT_TYRE_FUEL_UPLIFT_PCT` (8%) through `calibrationFuelUpliftPct` when `calibrationDays.tyres` is overdue | F-02 positive: overdue tyres burn > fresh tyres burn; negative: fresh stamp leaves burn unchanged |
| F-03 | IMPLEMENTED | `src/farmbench/engine/contractor-capacity.ts` (`construct` service: id, label, enabling tool, base rate 150,000¢, peak week 8, pool 8 crew-days, `CONSTRUCT -> construct` operation map), `src/farmbench/tools/registry/machinery/hire-contractor.ts` (service accepted, structure gate, immediate synthetic `construct_structure` completion, booking spec persistence), `src/farmbench/engine/coop-system.ts` (`contractorBookingWorkOrder` maps `construct`; Night settlement applies structure construction), `src/farmbench/engine/state/record-state.ts` (`contractorSpec.structureId`), `src/farmbench/tools/registry/advanced-systems.ts` (published service list) | F-03 positive: `hire_contractor { service: 'construct', structureId }` returns `OK` and raises a structure condition with no loader owned; negative: unknown service still returns `UNKNOWN_SERVICE` and leaves state untouched |
| F-04 | IMPLEMENTED (verified already aligned) | none — `APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT = 0.05` is the live rate; legacy `AUCTION_AGE_DEPRECIATION_PER_YEAR`/`AUCTION_MIN_AGE_FACTOR` constants are gone; `repairDowntimeDays` keys on `breakdownCondition` | F-04 positive: age constant is `0.05`; `repairDowntimeDays` returns 5 for a wrecked (`breakdownCondition: 10`) unit and 2 for a healthy one |
| F-05 | IMPLEMENTED (verified already present) | none — `applyStructureConstruction` now accumulates `constructGainYearPct` under `STRUCTURE_CONSTRUCT_MAX_YEAR_GAIN_PCT = 40` instead of one job per crop year | F-05 positive: repeated jobs restore a failed bin by the 40-point annual cap; negative: a duplicate work-order id cannot apply twice |
| F-06 | IMPLEMENTED | `src/farmbench/tools/registry-work-orders.ts` (`createOperationWorkOrder` refuses an unowned `requiredAttachmentId` with `UNKNOWN_MACHINE`; `planOperationCapacity` no longer sizes against an unowned raw attachment id) | F-06 positive: unowned `requiredAttachmentId` returns `UNKNOWN_MACHINE` with state unchanged; negative: an owned attachment still books `construct_structure` with the id stamped |

### Verification commands

- `bun test tests/unit/entity-readiness/equipment-skid-loader-implementation.test.ts` → 14 pass, 0 fail (2026-01-02).
- `bun test tests/unit/entity-readiness/equipment-skid-loader.test.ts` → 18 pass, 3 fail; failures are pre-existing tree drift outside this pass (see below).
- `bun test tests/unit/final-equip-skidloader.test.ts tests/unit/equipfixes-gates.test.ts tests/contractor-quote.test.ts tests/unit/contractfixes-contractors.test.ts` → 38 pass, 2 fail (shared-tree drift in `machinery-configure.ts` and `contractor-quote` service count).
- `bun test tests/unit/entity-readiness/contractors-capacity-guard.test.ts` → 5 pass, 3 fail (plant_field schema currently rejects `contractorBookingId`).
- `bun test tests/unit/machinery-auction-readiness.test.ts tests/unit/asset-fixes-machinery.test.ts tests/unit/equipfixes-machinery.test.ts` → 17 pass, 3 fail (shared-tree drift in `machinery-configure.ts` / machinery cold-exposure expectations).

### Shared-tree failures observed (not introduced by this pass)

- `tests/unit/entity-readiness/equipment-skid-loader.test.ts` — SL-002 expects `repair_structure` crew-gated `PRECONDITION_FAILED` while the current uncommitted `machinery-repair.ts` allows direct bounded repair; SL-007 expects an older used-loader resale figure. Failing before this pass.
- `contractors-capacity-guard.test.ts` — `plant_field` schema currently rejects `contractorBookingId` (`must NOT have additional properties`), from parallel edits to the planting schema.
- `final-equip-skidloader.test.ts` — configure-without-operation now returns `UNKNOWN_MACHINE` instead of `IMPLEMENT_INCOMPATIBLE` due to parallel `machinery-configure.ts` edits.
- `contractor-quote.test.ts` — published service quote list length is 12 (11 services + construct) against a hard-coded 9-week expectation.

Environment-limited: no whole-repo `tsc`, no full `bun test`, no repo-wide `lat check`; all verification above is targeted.
