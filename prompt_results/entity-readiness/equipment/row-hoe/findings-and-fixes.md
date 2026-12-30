# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/equipment-26-row-hoe.md`. Evidence class `source-verified`
only — runtime behaviour was not re-probed.

## Open findings

| Id | Severity | Finding | Fix (file/symbol) | Positive regression | Negative regression |
|---|---|---|---|---|---|
| F-01 | Medium | `weed` is absent from `SPECIALTY_FOR_OPERATION` (`src/farmbench/engine/scheduler/index.ts`, lines 249-268). Consequently `operatorQualifiedForOperation` only applies `FIELD_WORK_MIN_SKILL` for a `weed` order (no `machine_operator` specialty), and activation's `machineOperation` (`registry-work-order-activation.ts` line 569) is false so the `PPE_REQUIRED` gate and `ppeReady` stamp are skipped. A hand without the machine-operator specialty can drive the 75 hp tractor/row hoe. | Add `weed: 'machine_operator'` to `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`. Keep the existing `equipmentOperationSafetyGate` (equipment_training) path. | Worker with `machine_operator` specialty + `equipment_training` + PPE binds a `weed` order and gets `ppeReady: true`; no `SPECIALTY_REQUIRED`/`PPE_REQUIRED`. | Worker without `machine_operator` gets `SPECIALTY_REQUIRED`; worker without PPE gets `PPE_REQUIRED`; the order stays unchanged. |
| F-02 | Medium | The 0.5 h attach switch and 4.0 km travel are not charged when the implement is supplied only through the work order's `tool` argument. `start_work_order(operation:'weed', tool:'row_hoe')` sets `order.configuredAttachmentId`, but `resolveMachineBinding` (`src/farmbench/tools/registry-work-order-activation.ts` line 1346) reads only `input.attachmentId` / the machine's stamped attachment, so `checkMachineConfigure` sees `nextAttachmentId: undefined`, `switchHours: 0`, `machineStampChanged: false`. The scheduler still resolves `configuredAttachmentId` for condition scaling, so the pass runs for free of attach time. | In `resolveMachineBinding`, fall back to `order.configuredAttachmentId` (or charge the switch when `order.configuredAttachmentId` differs from the machine's current stamp), and pass it to `checkMachineConfigure` so `switchKm`/`switchHours` are stamped by the activation block at lines 1223-1243. | Create a `weed` order with `tool: 'row_hoe'`, activate with the 75 hp tractor → `order.switchHoursPending === 0.5`, `totalDistanceKm` grows by `0.5×8 = 4.0`, and the first tick burns the switch before field hours. | Activate a second order whose machine is already stamped with the row hoe → no extra switch hours/kilometres are added. |
| F-03 | Medium | Row-width and working-depth settings are not exposed or checked for the hoe. `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts`) accepts `tyrePressureKpa`, `implementWeightKg`, `ballastKg` but no `rowSpacingM` / `workingDepth`. Row spacing comes only from `field.zones[].rowSpacingM` and the sole gate is `< 0.3 m` → `ROW_SPACING_MISMATCH` (`registry-work-order-activation.ts` line 929). The published 6.1 m working width is never matched to the planted spacing, and no depth input can trigger/avoid injury. | Add a `rowSpacingM`/`workingDepth` setting to `configure_machine` (`machinery-configure.ts`) stamped on `machine.configure`, and compare it with the field zone spacing and the catalog `working_width_m` in the activation weed gate; feed a depth deviation into `weedPassTimingOutcome`. | A 6.1 m hoe configured for 0.75 m rows passes a 0.75 m field; a mismatched width (e.g. 0.45 m vs 6.1 m) is refused with a specific code; a too-deep setting discloses before the pass. | A configured spacing that matches the field is admitted; a 0.25 m field still returns `ROW_SPACING_MISMATCH`. |
| F-04 | Low | The advertised 4 %/year auction depreciation (0.4 floor) is a dead legacy constant: `AUCTION_HOURS_SCALE`, `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` (`src/farmbench/engine/machinery.ts` lines 1912-1914) have no live caller; `auctionRealisedGrossCents` (line 2058) prices via `appraisalResaleCents` (0.05/yr, 0.4 cap). Separately, `buy_machine` stamps `acquisitionYearIndex/Day` only for `bulk_tank`, so a row hoe's auction passes `ageYears = 0` and calendar aging is omitted (resale/NAV use the hours proxy). | Remove or re-document the three legacy constants in `machinery.ts`; or stamp `acquisitionYearIndex/Day` on every purchased machine in `tools/registry/machinery.ts` (and `lease_machine`), then read `machineAgeYearsAt` in `auctionRealisedGrossCents`. | A row hoe bought in year 0 and held into year 2 carries an acquisition date and its auction/NAV age reflects the calendar; the documented age curve matches code. | A used row hoe with no acquisition date keeps `ageYears: 0` (documented) rather than silently applying a conflicting 4 % curve. |
| F-05 | Low | `get_machinery_status` / field observation omit `weedStage`, `weedPressure`, `hoeInjuryRisk`, `rowCrop`, `rowSpacingM` and `weedControl.nextEnablingTool` whenever `field.weedSeedbank` is `undefined` (only populated by the first agronomy tick), so an opening observation does not disclose where to start or the injury risk. `observe-views.ts` lines 5564-5595. | Change the guard to default seedbank (e.g. `field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK`) as done in `observe-alerts.ts` line 2858, so the weed block is always present. | Opening observation prints `weedStage`/`weedPressure`/`weedControl.nextEnablingTool: 'start_work_order'`. | A field with no crop stand still prints the weed block without crashing; a large-stage field still omits `weedControl`. |

## Re-verified resolved (not re-reported)

| Item | Evidence |
|---|---|
| COMMON-06 `recommendationId` admitted on `buy_machine` | `tools/input-schema-fallbacks.ts` `DEALER_HANDLER_ARG_KEYS.buy_machine` and `TOOL_ARG_ALIASES.recommendation_id` |
| COMMON-08 explicit lay-up codes | `machinery-logistics.ts` `lay_up_machine` returns `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` and posts one 8,500¢ line |
| Post-invoke invariants | `runner/dispatcher.ts` line 1660 `assertStateInvariants(nextState)` |
| F-EQ-02 odometer every phase | `machinery-system.ts` line 723 unconditional `applyMachineOdometer` |
| Row-spacing / canopy activation gates | `registry-work-order-activation.ts` lines 898-990 (`ROW_SPACING_MISMATCH`, `CANOPY_CLOSED`, `WEED_PRESSURE_BELOW_THRESHOLD`) |

## Out of scope / noted

- WEED-01 (no separate persisted herbicide-resistance field; `spray_field`
  tracks only `sprayApplications`): remains open, but the row hoe's own
  mechanical pass does persist `field.weedResistance`.

## Notes

- Prior report contents were replaced: findings re-derived from the current tree.
- No fixed-seed dispatcher probe was executed.

