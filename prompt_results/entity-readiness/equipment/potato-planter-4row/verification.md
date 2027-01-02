# Verification ledger — potato planter (4-row)

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree.
**No runtime probe was run**; every row is `source-verified` only.

## Method

- `rg`/direct reads of each cited file and symbol in the current tree.
- Verified each prompt-named anchor exists in the named file and is reachable by a
  live caller (or is intentionally module-internal and called on the tick).
- Names that are module-internal helpers were checked for a live caller rather
  than for an `export` keyword.

## Anchor check

| Anchor | File present | Symbol present | Live caller / note |
|---|---|---|---|
| `catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | catalog loaders |
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | includes `plant` |
| `tools/registry/machinery.ts#machineryToolEntries` | yes | yes | registry |
| `engine/equipment-acquisition.ts#buyMachine` | yes | yes | `buy_machine` handler |
| `engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | `lease_machine` handler |
| `engine/machinery.ts#checkMachineConfigure` | yes | yes | `configure_machine`, verdict |
| `engine/machinery.ts#headerCoversCrop` | yes | yes | planter crop-scope verdict |
| `engine/machinery.ts#applyMachineWear` | yes | yes | Night wear pass |
| `engine/machinery.ts#weatherWearMultiplier` | yes | yes | wear pass |
| `engine/machinery.ts#breakdownHazard` | yes | yes | breakdown roll |
| `engine/machinery.ts#machineWorkRateFactor` | yes | yes | dispatch `productiveHours` |
| `engine/machinery.ts#machineGrounded` | yes | yes | verdict, observe |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | fuel draw |
| `engine/machinery.ts#machineHoursUntilService` | yes | yes | service clocks |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | repair quote |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | repair quote |
| `tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | `repair_machine` |
| `engine/machinery.ts#resaleValueAtCondition` | yes | yes | NAV / resale |
| `engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | auction settles |
| `engine/machinery.ts#coldStartFailureRisk` | yes | yes | cold gate / exposure |
| `engine/machinery.ts#machineColdExposureLossPct` | yes | yes | Night exposure |
| `engine/machinery-system.ts#applyMachineLayUp` | yes | yes | called on Night (internal, not exported — intended) |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | tick system |
| `engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | called on Night (internal — intended) |
| `engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | called every tick (internal — intended) |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | called every phase (internal — intended) |
| `engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | includes `planter` |
| `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | `planter: 365` |
| `engine/calibration.ts#planterSeedErrorPct` | yes | yes | completion + notice |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | stand settlement |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | completion seam |
| `engine/crop-quality.ts#potatoBlightQuality` | yes | yes | potato grade |
| `tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | `configure_machine` |
| `tools/registry.ts#exportToolSchemas` | yes | yes | provider schema export |
| `engine/observe.ts#buildObservation` | yes | yes | observation |
| `engine/tick.ts#runTick` | yes | yes | tick loop |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | balanced ledger |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | NAV |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | post-invoke + tick |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | `0.25` |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | `4` |
| `tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | tool name (entry is `layUpToolEntry`) |
| `engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | called from `crop-zones.ts` and `crop-zone-commit.ts` zoned planting (F-03 fixed 2027-01-02) |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | admits `recommendationId` |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | called every phase (internal — intended) |

## Additional spot checks

- `src/farmbench/catalog/data/equipment.json`: one `potato_planter_4row` row;
  `potato_harvester_2row` is the only other potato-scoped machine.
- `src/farmbench/catalog/data/crops/potato.json`: `seed_rates` 2200 lb/ac,
  `typical_final_stand_fraction: null`, `nitrogen_reference_lb_ac: 200`.
- `src/farmbench/catalog/data/products/seed.json`: `seed-potato` at 28 c/lb.
- `MACHINE_BREAKDOWN`: emitted by `machinery-system.ts` in the Night wear pass
  (and posted from `observe-alerts.ts`) — F-04 fixed 2027-01-02.
- `zoneStandPlanterParity`: called from `crop-zones.ts` and `crop-zone-commit.ts`
  (zoned planting parity assertion) — F-03 fixed 2027-01-02.
- `lease_machine` machine object: now stamps `calibrationDays` via
  `deliveredCalibrationDays`, reaching parity with `buy_machine` — F-01 fixed
  2027-01-02.
- `scheduler/index.ts#conditionScalingAttachment`: predicate includes `'plant'`
  and `'fertilize'` alongside `'till'`/`'weed'` — F-02 fixed 2027-01-02.
- `latePlantingWindowVerdict`: deadline is now `min(finalPlantingDay,
  catalogPlantingWindowEndDay)`; potato is Jan DOY 125 — F-05 fixed 2027-01-02.
- Work-order readout: `effectiveAreaRateAcH` added to
  `WorkOrderObservation`/`WorkOrderView` and published by `workOrderGateView` —
  PLANTER-01 fixed 2027-01-02.

## lat.md references read

`machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`,
`catalog-domains.md`, `nutrient-herd-detail.md`, `land-water.md`, `weather.md`,
`finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`.

## Not performed

- No `bun test`, no full check chain, no live provider, no fixed-seed dispatcher
  probe. No source, test, catalog, config or `lat.md/` file was modified.
---

## Implementation verification (2027-01-02)

The audit above was source-verified only. After implementing the six findings,
the following targeted commands were run on the current tree:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-potato-planter-4row-implementation.test.ts` | **12 pass, 0 fail** (F-01, F-02, F-03, F-04, F-05, PLANTER-01) |
| `bun test tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` | **13 pass, 4 fail** (pre-existing PP4-01 / PP4-11 / PP4-13 failures in this shared tree; PP4-09 late-order now passes) |
| `bun test tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts` | **23 pass, 0 fail** |
| `bunx biome check` on the touched files (`tools/registry/machinery.ts`, `engine/observe-views.ts`, `engine/observe.ts`, `_elysia/app/src/protocol.ts`, the new test) | no errors; only pre-existing unused-import / shadow warnings |

### New regression coverage

`tests/unit/entity-readiness/equipment-potato-planter-4row-implementation.test.ts`:

- `F-01` — leased planter carries `calibrationDays.planter`; a fresh leased stand
  has `populationFactor = 1`; an aged stamp still thins the stand.
- `F-02` — a condition-55 planter lowers the scheduler `progressPct`; worn
  tractor vs worn planter give the same value (no double count).
- `F-03` — `zoneStandPlanterParity` returns false for drift and true for a
  matching stand; the callers are live in the zoned completion path.
- `F-04` — forced Night breakdown emits exactly one `MACHINE_BREAKDOWN` notice;
  healthy unit emits none.
- `F-05` — arrival one day past the catalog planting window is refused with
  `plantingWindowEndDay: 125`; arrival on the window close day is accepted.
- `PLANTER-01` — condition-55 planter readout reports effective 2.55 ac/h;
  condition-100 reports 3 ac/h.

No golden/reference artifact regeneration was required (no reference hash covers
these paths). The four PP4 pre-existing failures and other files' unrelated
in-flight changes were left untouched.
