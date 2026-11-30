# Verification — weeding and stone removal

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check
chains, live providers, or public-dispatcher calls were executed; no fixed-seed probe
was authorized. Every claim below is a source check.

## Source checks performed

- Read the prompt, `prompts/consequences/README.md` (10 gates, matrix columns,
  anti-disappearance/anti-laundering rules), root `README.md`/`CHANGELOG.md` headers,
  and sampled `lat.md/` design docs (`navigation.md`, `machinery-labor.md`).
- Read the equipment catalog, weed/stone and field-operation implementation before
  consulting any prior audit.
- Verified each cited `src/...#symbol` with directory-level content search and read
  the defining and calling sites; only real ids/symbols are cited.

## Symbols verified (live caller traced)

`EQUIPMENT_OPERATIONS`, `parseEquipmentCatalog`, `stone_picker`/`mechanical_weeder`/
`row_hoe` catalog rows, `stone_pick`/`weed` scheduler operations,
`initialStoneLoadForTexture`, `stoneDamageProbability`, `stoneBruiseRiskPct`,
`stoneBruiseDockagePct`, `stoneQualityFactor`, `stoneCeilingByCrop`,
`STONE_SENSITIVE_CROPS`, `isStoneSensitiveCrop`, `stoneDockageSensitivityForCrop`,
`compactionUplift`, `mechanicalSeedbankAfter`, `weedSeedBankEntryAfterControl`,
`weedPassTimingOutcome`, `weedToolForOrder`, `weedToolDecision`,
`weedSeedBaseReturn`, `weedStageFromSeedbank`, `advanceWeedSeedbank`,
`projectWeedSeedbank`, `rotationWeedPressure`, `weedSpeciesTreatmentChargeCents`,
`weedManagementAlerts`, `applyFieldOperationCompletion`, `machinePhysicsForOrder`,
`applyCropWorkOrderCompletion`, `tillagePolicySettlement`, `CALIBRATION_KINDS`,
`CALIBRATION_INTERVAL_DAYS`, `calibrationOverdue`, `applyMachineWear`,
`weatherWearMultiplier`, `breakdownHazard`, `machineGrounded`, `GROUNDED_CONDITION`,
`machineWorkRateFactor`, `machineHoursUntilService`, `coldStartFailureRisk`,
`machineColdExposureLossPct`, `repairMachine`, `repairQuoteCents`,
`repairDowntimeDays`, `createMachinerySystem`, `runScheduledMaintenance` (internal
caller), `applyMachineLayUp`, `layUpCoverActive` (module-private, live caller),
`MACHINE_LAY_UP_COST_CENTS`, `repairToolEntries`, `repairMachine` tool entries,
`calibrate_equipment`, `lay_up_machine`, `get_machinery_status`, `get_upkeep`,
`resaleValueAtCondition`, `auctionSettlement`, `buildObservation`, `runTick`,
`postLedgerEntry`, `computeNav`, `scoreFarmRun`, `forcedLiquidationNav`,
`assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Stone load, seedbank, compaction, wear, debt and damaged lots persist in state with
  no reset located; multi-season pressure threads through `projectWeedSeedbank` and
  rotation history.
- Completion writes are clamped assigns; repair quotes use a full-condition basis;
  replay safety additionally rests on dispatcher idempotency (design-doc
  committed-artifact).

## Seed and ruleset identity

Seeds 1/2/3, `standard` ruleset, observability `full`, herd detail, `baseline`
perturbation, `standard` difficulty, `pragmatist` stance, 365-day horizon (730 days for
multi-season claims; `realism_v1` where zone/grid spread matters). Runtime not
re-probed, so seed-indexed outcomes are asserted only as designed behavior.

## Unverified items

- Any runtime success, price level, or timing outcome (no probe authorized).
- Explicit wet/frozen refusal for `stone_pick` (not located; recorded in gate 01).
- Implement spill/fire, hopper/residue cleaning, resistance, cross-field spread, and
  donation/feed laundering guards (symbols absent; findings F-13-01–04, not seams).
- `tillageFuelMultiplier` / `compactionYieldFactor` anchors (no matching export;
  finding F-13-05).
