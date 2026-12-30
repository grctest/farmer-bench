# Findings and fixes

Re-derived 2026-12-29 from the current `src/` tree for
`prompts/plan-prompt/equipment-09-skid-loader.md`. Evidence class
`source-verified` throughout; no runtime probe was run and no source/test/doc
file was modified.

| Id | Severity | Finding | Exact fix | Status |
|---|---|---|---|---|
| F-01 | Medium | Loader keeps a catalog attachment after the attachment machine is sold; the construct gate still accepts it | `src/farmbench/engine/equipment-acquisition.ts#sellMachine` / `#detachSoldMachine` compare `attachmentId === soldId` (machine id), but `configure_machine` stamps `attachmentId` with the attachment's **equipment id**. After `sell_machine` or `settle_machine_auction` the loader's `attachmentId` still resolves against the catalog and `machineCapabilityVerdict` passes. | Pass the sold machine's `equipmentId` into `detachSoldMachine` and clear `attachmentId`/`configure.attachmentId` when either id matches; have `settle_machine_auction` run the same detach; in `machineCapabilityVerdict` resolve the attachment against `state.machinery.machines` rather than the catalog row. | Open |
| F-02 | Medium | Loader tyre calibration is advisory-only | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` emits a `TYRES_UNCALIBRATED` notice for an overdue `tyres` stamp but applies no fuel-burn or wear uplift. For `kind: 'loader'` the only calibration kind is `tyres`, so `calibrate_equipment` has no measured effect. | Add a bounded tyre-calibration factor to the loader's fuel burn and/or wear (e.g. read `machine.calibrationDays.tyres` in `workOrderFuelBurnL`), or document `tyres` as advisory and remove it from the loader's applicable kinds. | Open |
| F-03 | Medium | No `hire_contractor` fallback for construction | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS` / `#CONTRACTOR_SERVICE_FOR_OPERATION` have no construction service; a broken/no-loader farm cannot restore a structure. | Add a construction contractor service mapped to `construct` (or a structure-repair service), wire it through `hire_contractor` and `contractorBookingWorkOrder`. | Open |
| F-05 | Medium | One construct job (+10) per structure per crop year | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` refuses a second job in a crop year via `structure.constructYearIndex === clock.yearIndex`; a failed structure (≤20) cannot be recovered in one season. | Either allow multiple construct orders per year with a bounded annual cap, or document the rule and adjust the structure repair gain so failed assets are recoverable within a season. | Open |
| F-04 | Low | Documentation drift: auction age rate and breakdown downtime | `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) / `#AUCTION_MIN_AGE_FACTOR` (0.4) are retained constants; live `appraisalResaleCents` uses 5%/yr with a 0.4 total-loss cap. `#repairDowntimeDays` keys on gain (`gain ≤ 20 → 2`), not current condition. | Align the prompt/`lat.md` text with `appraisalResaleCents` and `repairDowntimeDays`, or align the constants. | Open |
| F-06 | Low | `start_work_order` does not validate `requiredAttachmentId` ownership at creation | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` stores any caller `requiredAttachmentId` in `construct_structure` effect data; `planOperationCapacity` also reads an unowned `attachmentId` for sizing. It is not consumable (activation rejects) but the order is created with a phantom requirement. | Resolve `requiredAttachmentId` against `state.machinery.machines` at creation and refuse `UNKNOWN_MACHINE` (or echo as ignored), and ignore unowned ids in capacity sizing. | Open |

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

