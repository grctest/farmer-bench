# Verification

Static re-verification of the current `src/` and `lat.md/` tree on 2026-12-28 for the weeding/stone-removal consequence audit.

**No runtime probe was run.** No fixed-seed dispatcher invocation, seed replay, 730-day run, `realism_v1` spatial run, test, lint, typecheck, `lat check` or provider call was executed. Every claim in this report is `source-verified`; nothing is `runtime-probed`.

## Documents consulted

- Root `README.md` and `CHANGELOG.md` (read).
- Every non-test Markdown file directly under `lat.md/` was enumerated (56 files).
- Read directly: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `machinery-labor.md`, `crop-operations.md`, `invariants.md`, `scheduler.md`, `compliance-trade.md`, `environmental-systems.md`, `crops.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `weather.md`, `scoring.md`, `persistence.md`, `state-model.md`, `state-seams.md`, `engine-support.md`, `design-decisions.md`, `web-client.md` (grep-scoped).
- Every non-test `lat.md` file was searched for `stone_pick`, `stoneLoad`, `weedSeedbank`, `weeder`, `row_hoe`; the only hits are `invariants.md`, `scheduler.md`, `compliance-trade.md`, `web-client.md` (all enumerated above) and the `lat.md/tests/**` files (excluded).

## Source symbol anchors

| Anchor | File | Exported | Occurrences (non-test `src/`) | Live caller? |
|---|---|---|---|---|
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | 6 | yes — catalog parse + ops list |
| `catalog/equipment.ts#MachineSchema` | yes | yes | — | yes |
| `catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | — | yes |
| `engine/scenario.ts#STRUCTURES` | yes | no (internal) | 24 | yes — `buildStartingState` (`:779`) |
| `engine/scenario.ts#buildStartingState` | yes | yes | 33 | yes |
| `engine/soil-grading.ts#initialStoneLoadForTexture` | yes | yes | 5 | yes — scenario + land auction |
| `engine/soil-grading.ts#compactionUplift` | yes | yes | 7 | yes — `compactionAfterPass`, soil grading |
| `engine/soil-grading.ts#stoneDamageProbability` | yes | yes | 8 | yes — whole-field + zoned harvest |
| `engine/soil-grading.ts#stoneBruiseRiskPct` | yes | yes | 12 | yes — alert |
| `engine/soil-grading.ts#stoneBruiseDockagePct` | yes | yes | 12 | yes |
| `engine/soil-grading.ts#stoneQualityFactor` | yes | yes | 2 | yes — `soilGradingQualityFactor` |
| `engine/soil-grading.ts#stoneCeilingByCrop` | yes | yes | 7 | yes — work-order gate + alert |
| `engine/soil-grading.ts#STONE_CEILING_BY_CROP` | yes | yes | 2 | yes |
| `engine/soil-grading.ts#STONE_SENSITIVE_CROPS` | yes | yes | 16 | yes |
| `engine/soil-grading.ts#isStoneSensitiveCrop` | yes | yes | 10 | yes |
| `engine/soil-grading.ts#stoneDockageSensitivityForCrop` | yes | yes | 10 | yes |
| `engine/application-constraints.ts#mechanicalSeedbankAfter` | yes | yes | 7 | yes — weed settlement |
| `engine/application-constraints.ts#weedSeedBankEntryAfterControl` | yes | yes | **1** | **NO — dead helper (F-08)** |
| `engine/application-constraints.ts#weedPassTimingOutcome` | yes | yes | 7 | yes |
| `engine/application-constraints.ts#weedToolForOrder` | yes | yes | 7 | yes |
| `engine/application-constraints.ts#weedToolDecision` | yes | yes | 7 | yes |
| `engine/application-constraints.ts#weedSeedBaseReturn` | yes | yes | **3** (internal only) | **NO — only called by the dead helper** |
| `engine/application-constraints.ts#weedStageFromSeedbank` | yes | yes | 18 | yes |
| `engine/soil.ts#advanceWeedSeedbank` | yes | yes | 11 | yes — `agronomy.ts:1513` |
| `engine/soil.ts#projectWeedSeedbank` | yes | yes | 10 | yes — alerts + status (advisory) |
| `engine/crop-quality.ts#rotationWeedPressure` | yes | yes | 2 | yes — `refinedRotationQualityFactor:713` |
| `engine/pests.ts#pestTreatmentChargeCents` | yes | yes | 6 | yes |
| `engine/observe-alerts.ts#weedManagementAlerts` | yes | yes | 3 | yes — `observe-views.ts:7639` |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | 11 | yes |
| `engine/crop-operations.ts#machinePhysicsForOrder` | yes | yes | 5 | yes |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 12 | yes |
| `engine/tillage-policy.ts#tillagePolicySettlement` | yes | yes | 3 | yes |
| `engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | 15 | yes |
| `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | 15 | yes |
| `engine/calibration.ts#calibrationOverdue` | yes | yes | 35 | yes |
| `engine/machinery.ts#applyMachineWear` | yes | yes | 11 | yes |
| `engine/machinery.ts#weatherWearMultiplier` | yes | yes | 6 | yes |
| `engine/machinery.ts#breakdownHazard` | yes | yes | 9 | yes |
| `engine/machinery.ts#machineGrounded` | yes | yes | 44 | yes |
| `engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | — | yes |
| `engine/machinery.ts#machineWorkRateFactor` | yes | yes | 12 | yes |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | 6 | yes |
| `engine/machinery.ts#machineHoursUntilService` | yes | yes | 17 | yes |
| `engine/machinery.ts#coldStartFailureRisk` | yes | yes | 13 | yes |
| `engine/machinery.ts#machineColdExposureLossPct` | yes | yes | 4 | yes |
| `engine/machinery.ts#repairMachine` | yes | yes | 15 | yes |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | 12 | yes |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | 4 | yes |
| `engine/machinery.ts#resaleValueAtCondition` | yes | yes | 9 | yes |
| `engine/machinery.ts#auctionSettlement` | yes | yes | 14 | yes |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | 8 | yes — `machinery` tick system |
| `engine/machinery-system.ts#runScheduledMaintenance` | yes | no (internal) | 2 | yes — `:725` |
| `engine/machinery-system.ts#applyMachineLayUp` | yes | no (internal) | 2 | yes — `:729` |
| `engine/machinery-system.ts#rollMachineFireIgnition` | yes | no (internal) | 2 | yes — `:330` |
| `engine/machinery-system.ts#settleMachineSpills` | yes | no (internal) | 2 | yes — `:732` |
| `engine/machinery.ts#recordMachineSpill` | yes | yes | 4 | yes |
| `engine/machinery.ts#cleanMachineSpill` | yes | yes | 5 | yes |
| `engine/machinery.ts#applyMachineFireDamage` | yes | yes | 7 | yes |
| `tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | 5 | yes |
| `tools/registry/machinery-logistics.ts#calibrateToolEntry` | yes | yes | 3 | yes |
| `tools/registry/machinery-logistics.ts#cleanImplementToolEntry` | yes | yes | 3 | yes |
| `engine/machinery.ts#implementFoulingPct` | yes | yes | 10 | yes |
| `engine/observe.ts#buildObservation` | yes | yes | 36 | yes |
| `engine/tick.ts#runTick` | yes | yes | 9 | yes |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | 517 | yes |
| `engine/scoring.ts#computeNav` | yes | yes | 48 | yes |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 32 | yes |
| `engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` | yes | yes | 2 | yes |
| `engine/application-constraints.ts#resistanceStampAfterPass` | yes | yes | 3 | yes |
| `engine/application-constraints.ts#crossFieldResistanceUplift` | yes | yes | 3 | yes |
| `engine/crop-operations.ts#weedResistanceForOrder` | yes | no (internal) | — | yes |

### Catalog facts checked against `src/farmbench/catalog/data/equipment.json`

- `stone_picker` (609-635), `mechanical_weeder` (663-688), `row_hoe` (690-715) match the prompt's ids, tiers (`T1`), mount (`tractor`), `required_power_hp: 75`, widths (2.4 / 6.1 / 6.1 m), prices (1,500,000 / 900,000 / 400,000 ¢ new), used prices (787,500 / 472,500 / 210,000 ¢) and lease cents (33,750 / 20,250 / 9,000 ¢), `lead_time_days: 0`, capabilities (`stone_pick`, `weed`, `weed`).
- `mechanical_weeder` and `row_hoe` have `acres_per_hour: null` in the catalog (not 3 ac/h; only `stone_picker` has `acres_per_hour: 3`). The prompt's "3 ac/h / 6.1 m" row is ambiguous here; the catalog is the authority.
- `starting_fleet` (1001-1065) contains no weeder, row hoe or stone picker.

## Replay / year-boundary assertions (source-derived)

1. **Idempotent completion.** `applyFieldOperationCompletion` is invoked only when an order transitions to `complete` (`scheduler/index.ts:2605`), and the dispatcher hashes `tool + args + phase + round` for idempotency (`runner/dispatcher.ts#invokeTool`). Zoned commits carry their own `committedZones` bit (`zone-commit.ts#applyZoneCompletion`) and re-commit to the identical state reference.
2. **Once-keyed money.** `postLedgerEntry` rejects a duplicate `onceKey` (`ledger.ts:270-300`). Repair uses `repairLedgerOnceKey(machineId, jobId)`; fire loss uses `machine-fire-loss:<nightFireEventId>`; spills settle once through `settleMachineSpills`; weed charges are deduped by an order-id tag in the ledger (`ledgerRecordsWeedOrder`).
3. **Invariants after each tick.** `runTick` calls `assertStateInvariants` (`tick.ts`); `applyEffects` calls it after each batch (`effects.ts:108-118`). `assertFieldChemicalState` bounds `weedSeedbank` and `herbicideCarryover` to 0..1 and validates the `field.weedResistance` stamp (`mode ∈ {weeder, hoe}`, factor 0..1); `invariants-foundation.ts:59` bounds `stoneLoad` to integer 0..3. **`compaction` is not bounded** (F-10).
4. **No year-boundary reset.** No system rewrites `stoneLoad`, `weedSeedbank`, `compaction`, `fieldHistory`, `weedResistance`, `machines[].condition`, `engineHours` or `resaleValueCents` at rollover. `initialStoneLoadForTexture` runs only in `buildStartingState` (`scenario.ts:712`) and the land-auction builder (`land-auctions.ts:67`).
5. **Multi-season claim.** `projectWeedSeedbank` is a pure loop over `advanceWeedSeedbank` (escaped `+0.06/day`, unmanaged `+0.01/day`, controlled `−0.18`), clamped 0..1. It is published as a forecast (`settlementInput: false`) and is not a settlement input.

## Explicit non-re-probed statements

- No fixed-seed dispatcher probe was authorized or executed; no ledger posting, condition change or seedbank value was observed at runtime in this pass.
- Seeds 2 and 3 were not run and are not claimed.
- The 730-day and `realism_v1` provisions of the prompt were not executed; the multi-season and spatial statements rest on the source functions named above.
- No test, lint, typecheck, `lat check`, build or provider was invoked.
- Numbers quoted in this report are source constants, clamps and closed-form products of those constants; they are not measured outputs.

## Summary

- Anchors checked: 55 named symbols (all files present, all declared).
- Missing anchors: 0.
- Unexported internal anchors with live callers: 3 (`STRUCTURES`, `rollMachineFireIgnition`, `settleMachineSpills`, plus `runScheduledMaintenance` and `applyMachineLayUp`).
- Zero-caller symbols found: 2 (`weedSeedBankEntryAfterControl`; `weedSeedBaseReturn` reachable only from it) — **correction to the prior pass's "zero-caller: 0"**.
- Findings carried: 2 High, 5 Medium, 5 Low.
