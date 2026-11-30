# Verification — loaders and attachments

Runtime NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains or
live providers were run. All claims below are source-derived (implementation read plus
caller verification via search); no claim asserts runtime success.

## Source checks performed

- Read current prompt file and `prompts/consequences/README.md`; read non-test
  `lat.md/*.md` docs (agent-readiness, remediation-state, code-quality-improvements,
  tool-catalog, tool-plumbing, tools, navigation) plus root README/CHANGELOG as map.
- Read `src/farmbench/catalog/data/equipment.json` loader rows (ratedLoadT 1.5/0.8/1.2/1.0,
  suitableConstructTasks per attachment).
- Read `src/farmbench/engine/application-constraints.ts` gate region (lines 1980–2110):
  `WRONG_ATTACHMENT_CODE`, `LOADER_OVERLOAD_CODE`, `ATTACHMENT_CONSTRUCT_SUITABILITY`,
  `constructAttachmentGate`, `loaderOverloadWearUpliftPct`, `loaderTipHazardPct`.
- Read `src/farmbench/engine/labor.ts` safety-gate region (lines 635–729).
- Read `src/farmbench/engine/machinery-system.ts` Night fire region (lines 280–310) and
  spill-settlement region (lines 1660–1710+).
- Searched all of `src/` for callers of every cited helper; unwired helpers confirmed
  by zero hits outside definition/doc comments.

## Symbols verified (definition + at least one live caller unless noted helper-only)

`configureMachineToolEntry`, `checkMachineConfigure`, `createOperationWorkOrder`,
`advanceWorkOrder`, `completeWorkOrder`, `applyMachineWear`, `weatherWearMultiplier`,
`breakdownHazard`, `machineGrounded`, `machineryNeglectUpliftPct`, `machineFuelBurnL`,
`fuelBurnAgainstReserve`, `machineHoursUntilService`, `machineServiceOverdue`,
`coldStartFailureRisk`, `machineColdExposureLossPct`, `runScheduledMaintenance`,
`applyMachineLayUp`, `createMachinerySystem`, `applyStructureConstruction`,
`applyInfrastructureConstruction`, `applyMachineStormDamage`, `applyFloodAssetExposure`,
`applyFieldOperationCompletion`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`,
`advanceInfrastructureNight`, `infrastructureBlocksField`, `failedInfrastructureCount`,
`repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`,
`openRepairJob`, `completeRepairJob`, `resaleValueAtCondition`, `auctionRealisedGrossCents`,
`machineSaleQuoteCents`, `auctionSettlement`, `recordMachineSpill`, `containMachineSpill`,
`cleanMachineSpill`, `applyMachineFireDamage`, `fatigueGainForHours`, `recordViolation`,
`buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`,
`scoreFarmRun`, `assertStateInvariants`. Helper-only (no live caller): `constructAttachmentGate`,
`loaderOverloadWearUpliftPct`, `loaderTipHazardPct`, `loaderOperatorSafetyGate`,
`settleMachineFireCleanup`, `quoteCustomHireReplacement`, `customHireWindowAvailable`.

## Replay / year-boundary assertions (source-derived, not executed)

- Construct idempotency stamps (`lastConstructWorkOrderId`/`lastConstructMachineId`),
  fire per-event ids, spill per-spill `onceKey`, and storm/flood event stamps prevent
  double gain/charge under duplicate completion hooks and replay — by code reading.
- Day-365 rollover: no reset of wear, hours, service/fuel debt, asset condition/failure
  flags, crop damage, defect liabilities or resale history found in traced seams.
- Lay-up is year-scoped and does not create phantom capacity — by code reading.

## Run identity

Seeds 1/2/3, `standard`, full observability, herd detail, baseline, standard, pragmatist,
365 days (730 for infrastructure), `realism_v1` zoned access. No probe authorized or run.

## Explicitly unverified

- Runtime success of any dispatcher path; timing/economics magnitudes beyond
  source-derived bounds; alternate-buyer/donation/collateral parity for loader-attached
  damage beyond traced sale/auction paths; caller-override resistance at every edge.
