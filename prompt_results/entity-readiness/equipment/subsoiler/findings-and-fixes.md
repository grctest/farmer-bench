# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/equipment-19-subsoiler.md`. Method: source verification
plus a validation-boundary probe of the closed tool schemas (no dispatcher run).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| SUB-01 | Critical | The provider-visible `start_work_order` schema (`tools/registry/scheduler.ts#start_work_order` built through `schemaWithExtraArgs`) admits only `depthCm`, `passes` and `workingDepthCm`; `deepDepthCm`, `deepDepthMm`, `deepDepthIn`, `shankSpacingCm`, `spacingCm` and their snake_case spellings are not properties. Because the schema is closed (`additionalProperties: false`), `validateToolArgs` rejects every deep-till call with `must NOT have additional properties`. `planDeepTillEffect` can therefore be reached only by direct engine/test callers, and every public `till` order carries no `deep_till` effect, so `deepReach = 0` and `field.deepCompaction` is never reduced. | Add the deep keys and snake_case aliases to the `extras` object in `tools/registry/scheduler.ts#start_work_order` (and to `TOOL_ARG_ALIASES`), so `schemaWithExtraArgs` emits them with the `MACHINE_PHYSICS_BOUNDS` ranges (5–60 cm depth, 15–120 cm spacing). Add a dispatcher test through `validateToolArgs` + `invokeTool`. |
| SUB-02 | Medium | `applyFieldOperationCompletion` (`engine/crop-operations.ts`) computes `deepRelief = deepReach * spacingFactor` with no implement `conditionFactor`, while the surface path multiplies `compactionRetention` by it. A subsoiler at condition 50 reduces `deepCompaction` by the same share as a condition-100 unit (the worn unit only runs slower via `machineWorkRateFactor`). | Fold the already-resolved `conditionFactor` into `deepRelief` (e.g. `deepRelief = deepReach * spacingFactor * conditionFactor`) so a swung or worn shank leaves more subsoil compaction. |
| SUB-03 | Medium | `regimeFuelUplift` in the machinery tick (`engine/machinery-system.ts:396`) is called **without** the resolved working implement, while `workOrderFuelBurnL` passes it. A `cultivator_depth` (or `tyres`) stamp written on the subsoiler therefore never raises the tractor's on-board `fuelTankL` draw; for the 250 L 150 hp tractor the advertised calibration draft consequence is dead on the tank path. | Pass the resolved implement (`workingMachineId(next, operatingOrder, boundId)`) as the fifth argument of the tick-time `regimeFuelUplift` call, matching `workOrderFuelBurnL`. |
| SUB-04 | Low | `recommendationId` is still not a property of the closed `buy_machine` schema on either `inputSchema` or `validationInputSchema`; `validateToolArgs` rejects a purchase carrying one with `must NOT have additional properties`. The implementation note that COMMON-06 is resolved does not hold in the current tree. | Admit `recommendationId` in the `buy_machine` provider surface (add it to `DEALER_HANDLER_ARG_KEYS` **and** to the strict `handlerArgSurfaceFor` set so `mutationToolArgKeys` retains it), or document it as unsupported. |
| SUB-05 | Low | `field.deepCompaction` is a single 0–1 scalar with no depth profile: no code path ever *generates* deep compaction from traffic, and `applyFieldOperationCompletion` seeds it from surface `field.compaction` on the first pass. The agent cannot see "a compacted layer within reach"; after a wet pass the surface and deep indices are coupled. | Either seed/persist an independent deep-compaction layer (e.g. from wet heavy passes) and publish a reach band, or make the `?? field.compaction` alias explicit in the field readout and tool docs. |
| SUB-07 | Low | `AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) and `AUCTION_MIN_AGE_FACTOR` (0.4) are declared in `engine/machinery.ts` with no readers; `appraisalResaleCents` actually uses `Math.min(0.4, ageYears × 0.05)` (5 %/yr). `buy_machine` stamps `acquisitionYearIndex/Day` only for `bulk_tank`, so a subsoiler's auction `ageYears` is always 0 and no age depreciation applies. | Delete the dead constants or wire them into `appraisalResaleCents`; stamp `acquisitionYearIndex/Day` on every bought machine (or document the hours proxy the NAV path uses) so auction age is consistent. |
| SUB-06 | Low | Deep-rip capacity is derived only from width (3 m) and speed (5 kph): the work-order plan is the same 1.2 ha/h regardless of `workingDepthCm`; depth raises fuel only. A deeper pass does not take longer as a real subsoiler does. | Optional: add a bounded depth/speed derate to the capacity plan for `deep_till` (e.g. deepen the pass slows the effective field speed), keeping width authoritative. |

## Regression scenarios

**SUB-01**

- Positive: `start_work_order { operation: 'till', fieldId, deepDepthCm: 45, shankSpacingCm: 30 }`
  passes `validateToolArgs` (no `additional properties` issue) and the created
  order's `effectData.kind` is `deep_till` with `workingDepthCm: 45`, so the
  subsequent completion lowers `field.deepCompaction`.
- Negative: `deepDepthCm: 200` is rejected with `INVALID_TILL_SETTINGS` (not a
  schema `VALIDATION_ERROR`), and a legacy `till` order with no deep keys still
  changes only the surface compaction.

**SUB-02**

- Positive: two identical 45 cm / 30 cm passes on identical fields, one with a
  condition-100 subsoiler and one at condition 50, leave the condition-50 field
  with strictly greater `deepCompaction`.
- Negative: a fresh 30 cm pass (deepReach 0.25) leaves the deep index closer to
  its pre-pass value than a 45 cm pass, and a 20 cm `till_soil` pass never
  changes `deepCompaction` downward.

**SUB-03**

- Positive: a subsoiler whose `calibrationDays.cultivator_depth` stamp is older
  than 365 days produces a higher tractor `fuelTankL` draw than a fresh stamp
  for the same order and hours.
- Negative: a subsoiler stamped on the current day draws exactly the fresh
  baseline, and a 150 hp tractor without the stamp falls back to its own
  calibration record.

**SUB-04**

- Positive: `buy_machine { equipmentId: 'subsoiler', recommendationId: 'REC-1' }`
  reaches the handler and can consume a matching persisted recommendation.
- Negative: a stale or mismatched recommendation still fails `STALE_ADVICE` /
  `VALIDATION_ERROR` without minting cash.

**SUB-05**

- Positive: an observation/`get_soil_report` readout discloses the deep
  compaction reach band and whether the field has deep compaction at all.
- Negative: a field with `deepCompaction === undefined` is reported as
  `no-deep-compaction-layer`, not `0`.

**SUB-07**

- Positive: a subsoiler bought in year 0 and auctioned two years later realises a lower hammer than the same condition/hours machine sold immediately in year 0.
- Negative: a machine with no acquisition date still prices from hours and condition without throwing, and the NAV and hammer bases remain within the published ±10 % band.

**SUB-06**

- Positive: a 45 cm deep-till order plans a lower `areaRateAcH` than a 30 cm pass
  on the same 3 m subsoiler.
- Negative: the 3 m width still caps the plan regardless of caller-supplied
  `implementWidthM`.

## Resolved / verified-in-current-source items

- `assertStateInvariants` runs on post-invoke state from
  `src/farmbench/runner/dispatcher.ts` (line 1660).
- `applyMachineOdometer` runs on every phase in every ruleset
  (`engine/machinery-system.ts`, outside the Night guard).
- `lay_up_machine` is provider-visible and returns explicit non-destructive
  codes (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`,
  `INSUFFICIENT_FUNDS`) while posting one 8,500¢ ledger line.
- The six-night cold-exposure annual cap **is** present now:
  `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` with `coldExposureCount`
  enforcement in `applyMachineColdExposure` (the prompt caveat is stale).
- The engine-side deep-till seam (`planDeepTillEffect`, `deepTillFuelUpliftPct`,
  `applyFieldOperationCompletion` deep block) is live; only its public-schema
  admission is broken (SUB-01).
