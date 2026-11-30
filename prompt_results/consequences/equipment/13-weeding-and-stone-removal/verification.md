# Verification — weeding and stone removal

Runtime behavior was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains or live providers
were run. No public-dispatcher probe was authorized. All claims are source-derived only; source derivation proves
seam structure, never dispatcher-path success.

## Source checks performed

- Read the current prompt file, `prompts/consequences/README.md`, every non-test Markdown file directly under
  `lat.md/`, plus root `README.md` and `CHANGELOG.md` for the implementation map.
- Read current `src/farmbench/catalog/data/equipment.json` (ids verified at lines for stone_picker, mechanical_weeder,
  row_hoe), `src/farmbench/engine/soil-grading.ts`, `src/farmbench/engine/application-constraints.ts`,
  `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/pests.ts`,
  `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/crop-operations.ts`,
  `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/tillage-policy.ts`,
  `src/farmbench/engine/calibration.ts`, `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/machinery-system.ts` and registries `machinery-logistics`, `machinery-repair`,
  `registry-work-order-activation`.
- Grep-verified every cited `src/...#symbol`: all resolve except the two open findings (resistance/cross-field
  callers, weaker-outlet parity callers).

## Symbols verified (definition + caller where stated)

`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`, `initialStoneLoadForTexture`,
`stoneDamageProbability`, `stoneBruiseRiskPct`, `stoneBruiseDockagePct`, `stoneQualityFactor`,
`stoneCeilingByCrop`, `STONE_CEILING_BY_CROP`, `STONE_SENSITIVE_CROPS`, `isStoneSensitiveCrop`,
`stoneDockageSensitivityForCrop`, `compactionUplift`, `mechanicalSeedbankAfter` (crop-operations caller),
`weedSeedBankEntryAfterControl`, `weedPassTimingOutcome` (crop-operations + activation callers),
`weedToolForOrder`, `weedToolDecision`, `weedSeedBaseReturn`, `weedStageFromSeedbank`,
`RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` (definition only), `resistanceStampAfterPass` (definition only),
`crossFieldResistanceUplift` (definition only), `advanceWeedSeedbank`, `projectWeedSeedbank`,
`rotationWeedPressure`, `weedSpeciesTreatmentChargeCents`, `weedManagementAlerts`,
`applyFieldOperationCompletion`, `machinePhysicsForOrder`, `applyCropWorkOrderCompletion`,
`tillagePolicySettlement`, `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `calibrationOverdue`,
`applyMachineWear`, `weatherWearMultiplier`, `breakdownHazard`, `machineGrounded`, `GROUNDED_CONDITION`,
`machineWorkRateFactor`, `machineFuelBurnL`, `machineHoursUntilService`, `coldStartFailureRisk`,
`machineColdExposureLossPct`, `repairMachine`, `repairQuoteCents`, `repairDowntimeDays`,
`resaleValueAtCondition`, `auctionSettlement`, `createMachinerySystem`, `runScheduledMaintenance` (Night caller),
`applyMachineLayUp` (Night caller), `rollMachineFireIgnition`, `settleMachineFireLoss`, `settleMachineSpills`
(Night caller), `recordMachineSpill`, `cleanMachineSpill`, `cleanImplementToolEntry`, `implementFoulingPct`,
`implementCleaningGate`, `IMPLEMENT_FOULING_REFUSAL_PCT`, `calibrateToolEntry`, `repairToolEntries`,
`buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- `advanceWeedSeedbank`/`projectWeedSeedbank` carry seedbank across season boundaries; `rotationWeedPressure`
  carries per-field history; no reset writer was located.
- Stone load, compaction, wear, debt and downgraded output persist by the same fields across the boundary.
- Completion, treatment, repair and spill/fire settlements carry once-only shapes guarded by invariants.
- Structural readings only, not runtime proofs.

## Run identity

Seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon (730 days for multi-season seedbank claims). No authorized probe.

## Explicitly unverified

- Runtime success of any dispatcher path (not probed).
- Callers of `resistanceStampAfterPass`/`crossFieldResistanceUplift` (F-13-11).
- Weaker-outlet parity callers for downgraded lots (F-13-12).
- Numeric bounds beyond quoted clamps; behavior under retry/replay storms.
