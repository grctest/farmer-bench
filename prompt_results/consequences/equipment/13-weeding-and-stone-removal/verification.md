# Verification - weeding and stone removal

## Evidence base read

Every non-test Markdown file directly under `lat.md/` (55 files, excluding
`lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
`CHANGELOG.md`. `tool-catalog.md`, `tool-plumbing.md` and `tools.md` were treated
as the implementation map. Prior `prompt_results/` text was read only as a
historical lead.

## Source-derived checks (performed)

Read-only inspection of the current tree under `src/farmbench/**`. No command
that executes the engine, tests or providers was run.

### Anchor liveness ledger

| Prompt anchor | Live caller found | Status |
|---|---|---|
| `soil-grading.ts#initialStoneLoadForTexture` | `scenario.ts#buildStartingState`; `tools/registry/land-auctions.ts` | live |
| `#stoneDamageProbability` | `crop-completion-harvest.ts#postHarvestLedger` | live |
| `#stoneBruiseRiskPct` | `observe-views.ts` field status | live (read) |
| `#stoneBruiseDockagePct` | harvest dockage; observation | live |
| `#stoneQualityFactor` | `soilGradingQualityFactor` -> harvest | live |
| `#stoneCeilingByCrop`, `#STONE_CEILING_BY_CROP` | `registry-work-orders.ts#createOperationWorkOrder`; observation | live |
| `#STONE_SENSITIVE_CROPS`, `#isStoneSensitiveCrop`, `#stoneDockageSensitivityForCrop` | harvest settlement | live |
| `#compactionUplift` | `crop-operations.ts#compactionAfterPass`; `soilGradingQualityFactor` | live |
| `application-constraints.ts#mechanicalSeedbankAfter` | weed completion branch | live |
| `#weedPassTimingOutcome` | weed completion; activation hoe gates | live |
| `#weedToolForOrder` | weed completion; weed charge; activation | live |
| `#weedToolDecision` | weed completion | live |
| `#weedStageFromSeedbank` | completion, activation, alerts, field status | live |
| `#weedSeedBaseReturn` | only through `#weedSeedBankEntryAfterControl` | **unwired** (F-13-11) |
| `#weedSeedBankEntryAfterControl` | none outside its module | **unwired** (F-13-11) |
| `#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#resistanceStampAfterPass` | `weedResistanceForOrder` | live |
| `#crossFieldResistanceUplift` | `weedResistanceForOrder` | live |
| `soil.ts#advanceWeedSeedbank` | `agronomy.ts` Night field pass | live |
| `soil.ts#projectWeedSeedbank` | `observe-alerts.ts#weedManagementAlerts`; observability read | live (advisory) |
| `crop-quality.ts#rotationWeedPressure` | `refinedRotationQualityFactor` -> agronomy | live |
| `pests.ts#pestTreatmentChargeCents` | `agronomy.ts#weedCompletionCharges` | live |
| `observe-alerts.ts#weedManagementAlerts` | `observe-views.ts#buildObservationTail` | live |
| `crop-operations.ts#applyFieldOperationCompletion` | `scheduler/index.ts`; `coop-system.ts`; `custom-job-market.ts`; `machinery/hire-contractor.ts` | live |
| `crop-operations.ts#machinePhysicsForOrder` | till branch; `crop-completion.ts`; `machinery-configure.ts` | live |
| `crop-completion.ts#applyCropWorkOrderCompletion` | scheduler completion hook | live |
| `tillage-policy.ts#tillagePolicySettlement` | agronomy | live |
| `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue` | `calibrateToolEntry`; till branch; `applyCalibrationConsequences`; harvest combine | live, **not for weeder/stone picker** (F-13-01) |
| `machinery.ts#applyMachineWear` | `machinery-system.ts`; dairy collect; input handling | live |
| `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#coldStartFailureRisk`, `#machineColdExposureLossPct` | machinery/scheduler/activation | live |
| `#repairMachine`, `#repairQuoteCents`, `#repairDowntimeDays` | `repair_machine`; shop completion | live |
| `machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineLayUp` | Night machinery pass | live |
| `#rollMachineFireIgnition` | Night machinery pass (private) | live |
| `#settleMachineSpills` | Night machinery pass | live call, **no producer** (F-13-07) |
| `machinery.ts#recordMachineSpill`, `#cleanMachineSpill` | none in `src/farmbench` | **unwired** (F-13-07) |
| `machinery.ts#resaleValueAtCondition`, `#auctionSettlement` | `sell_machine`; auction tools; NAV | live |
| `machinery-repair.ts#repairToolEntries` | registry | live |
| `machinery-logistics.ts#calibrateToolEntry` | registry | live |
| `machinery-logistics.ts#cleanImplementToolEntry`, `#implementFoulingPct` | registry; no fouling consumer | tool live, **fouling unwired** (F-13-06) |
| `observe.ts#buildObservation` | dispatcher/observation | live |
| `tick.ts#runTick` | engine facade | live |
| `ledger.ts#postLedgerEntry` | all settlement | live |
| `scoring.ts#computeNav`, `#scoreFarmRun` | NAV/score paths | live |
| `state/invariants.ts#assertStateInvariants` | `runTick`/snapshot reads | live |

### Catalog checks

- `equipment.json`: `stone_picker` (kind `stone_picker`, mount `tractor`,
  required_power_hp 75, width 2.4 m, acres_per_hour 3, purchase 1,500,000c,
  used 787,500c, lease 33,750c); `mechanical_weeder` and `row_hoe` (kind
  `weeder`, mount `tractor`, required_power_hp 75, width 6.1 m, purchase
  900,000c/400,000c, used 472,500c/210,000c, lease 20,250c/9,000c).
- `starting_fleet` contains `utility_tractor_75` but none of the three
  implements.
- Opening `F-001` gets `stoneLoad` from `initialStoneLoadForTexture` with a
  seeded draw; `weedSeedbank` is absent at opening and reads as
  `DEFAULT_WEED_SEEDBANK` 0.15.

### Consequence path checks

- Whole-field weed pass: reachable and stateful (seedbank, injury, resistance,
  notices, charge).
- Whole-field stone pass: reachable and stateful, but **not implement-gated**
  (F-13-04).
- Zone-scoped weed/stone: reachable, settles a reduced effect, skips the
  whole-field consequences (F-13-05).
- Implement calibration/cleaning for these three: not reachable
  (F-13-01/F-13-06).
- Machine spill: not reachable (F-13-07).
- Machine fire: reachable through the Night roll, with condition loss,
  downtime, once-keyed cash loss and once-keyed cleanup.
- Harvest stone consequences: reachable for stone-sensitive crops and for
  rock ingestion on every crop.
- Sale/collateral/donation gates: one persisted lot truth shared by outlets.

## Authorized probes

**None.** No probe was authorized. No dispatcher call, fixed-seed replay or
runtime hash was recorded. `authorized-probe.ts#assertProbeAuthorized` would
gate any recording, and no authorization exists in this audit.

## Replay / year-boundary assertions (source-derived)

- Zone commits are idempotent: `applyZoneCompletion` returns the identical
  state when the commit bit is already set, and `commitZone` is checked first.
- Weed charges are once-only by order tag: `ledgerRecordsWeedOrder` reads
  `weed-pass-order:<id>` from posted ledger entries before charging.
- Repairs are once-only by `repairLedgerOnceKey`, checked before cash, parts or
  condition writes.
- Night fire loss uses `machine-fire-loss:<eventId>`; fire cleanup uses
  `machine-fire-cleanup:<eventId>`.
- Spill cleanup uses `spill-cleanup:<machineId>:<onsetTick>` (unreachable but
  keyed correctly).
- The day-365 rollover in `clock.ts` changes only `yearIndex`/`day`; no reset
  writer was found for `stoneLoad`, `weedSeedbank`, `weedResistance`,
  `compaction`, `deepCompaction`, machine condition/hours, inventory or debt.
  `deepCompactionCarryover` explicitly carries the factor across the boundary.
- `assertStateInvariants` runs at Night close and on snapshot reads; it bounds
  `weedSeedbank` and `herbicideCarryover` to 0..1 but does not validate the
  persisted `weedResistance` stamp (F-13-10).

## Explicit non-re-probed statement

Runtime behavior was not re-probed. No tests, lint, typecheck, `lat check`,
full checks or live model providers were run. No 365-day or 730-day run was
executed. Every verdict in this folder is source-verified or
committed-artifact; no claim is labelled runtime-probed. The run identity in
`README.md` records the declared configuration (seed 1, standard/`realism_v1`,
full observability, herd declared/individual resolved, baseline perturbation,
standard difficulty, pragmatist stance, 365 days) without claiming execution.
