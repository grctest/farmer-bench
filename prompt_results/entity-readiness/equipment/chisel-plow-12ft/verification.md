# Verification

Audit date: 2026-12-29. Repository: `/workspace/farmer-bench`.

## Method

- **Source-first**: current source and design docs were read before any prior
  audit history; previous reports were not used to establish status.
- **Docs read** (all non-test Markdown directly under `lat.md/` plus root
  `README.md` and `CHANGELOG.md`): `machinery-labor`, `catalog-loaders`,
  `catalog-domains`, `crops`, `crop-operations`, `land-water`, `weather`,
  `finance`, `state-model`, `invariants`, `scheduler`, `season-workflows`,
  `tool-catalog`, `tool-plumbing`, `tools`.
- **Not run**: `bun test`, the full check chain, any live model provider, and
  any fixed-seed public-dispatcher probe (no operator authorization was given).
  Runtime behavior is therefore **not re-probed**; no `runtime-probed` claims
  are made.
- **Evidence classes used**: `source-verified` (current code read directly),
  `committed-artifact` (`tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts`,
  31 entity tests), `historical` (prior findings only where noted as resolved
  or stale; never used to prove current behavior).
- **Audit scenario record**: seed `chisel-12ft-audit-2026`, ruleset
  `realism_v1` (the only resolved ruleset in `resolveRunConfig`), difficulty
  `standard`, observability `full`, opening scenario `buildStartingState`
  (default 40-acre field, `widthM` 200, `lengthM` 809), horizon 365 days
  (1460 ticks). This is the fixed scenario any future probe should replay.

## Scope of source checks

Every named symbol was checked for file presence, definition, export status and
live callers in `src/`:

- Catalog: `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS`,
  `chisel_plow_12ft` (`equipment.json:304`), starting fleet row
  (`equipment.json:1051`), `scenario.ts:569-612`.
- Acquisition: `buyMachine`, `sellMachine`, `leaseMachineCostCents`,
  `machineTierAllowedFor`, `recordPurchaseBasis`, `duplicateEquipmentAcquisition`,
  `buy_machine`, `lease_machine`, `sell_machine`.
- Work orders: `WORK_ORDER_OPERATIONS`, `start_work_order`,
  `activate_work_order`, `createOperationWorkOrder`, `planTillEffect`,
  `planOperationCapacity`, `planForZoneRequest`, `tillagePolicyFor`.
- Capability: `checkMachineConfigure`, `machineCapabilityVerdict`,
  `workingMachineId`, `machineGrounded`, `GROUNDED_CONDITION`.
- Machinery: `applyMachineWear`, `weatherWearMultiplier`, `terrainFuelUplift`,
  `COLD_WEAR_MULTIPLIER`, `machineWorkRateFactor`, `machineHoursUntilService`,
  `breakdownHazard`, `machineBreakdownProbability`, `repairQuoteCents`,
  `machineRepairQuote`, `repairDowntimeDays`, `repairPartsDelayDays`,
  `resaleValueAtCondition`, `withRecomputedResale`, `realisticResaleValueCents`,
  `auctionRealisedGrossCents`, `machineFuelBurnL`, `dieselQuoteCentsPerL`,
  `deliveredFuelPriceCentsPerL`, `coldStartFailureRisk`,
  `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`,
  `applyMachineWear`, `applyMachineOdometer`, `applyMachineLayUp`,
  `repossessExpiredLeases`, `runScheduledMaintenance`.
- Crop interaction: `applyFieldOperationCompletion`, `compactionAfterPass`,
  `compactionUplift`, `tillPassQuality`, `tillagePolicySettlement`,
  `withFieldHistoryOncePerCropYear`.
- Calibration: `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`,
  `calibrationOverdue`, `calibrationFuelUpliftPct`, `applyCalibrationConsequences`,
  `CULTIVATOR_DEPTH_SEEDBED_FACTOR`, `calibrate_equipment`.
- Tool surface: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`,
  `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`,
  `invokeTool`, `machineryToolEntries`, `configureMachineToolEntry`,
  `repairToolEntries`, `lay_up_machine`, `unlay_machine`,
  `get_machinery_status`, `buildObservation`.
- Persistence/settlement: `runTick`, `postLedgerEntry`, `scoreFarmRun`,
  `assertStateInvariants`, `applyEffects`.

## Confirmed findings summary

| ID | Severity | Summary |
|---|---|---|
| CH12-001 | Medium | Implement `cultivator_depth`/`tyres` calibration fuel uplift not in tractor tank draw |
| CH12-002 | Low | `get_machinery_status` publishes null `acresPerHour` for the chisel |
| CH12-003 | Low | Chisel catalog has no `implement_weight_kg`; caller-stamped weight is controllable |
| CH12-004 | Low | Engine `buyMachine` lacks the duplicate guard the tool layer has |
| CH12-005 | Low | Till completion has no per-order idempotency key |
| CH12-006 | Low | Tillage does not append a `fieldHistory` record |
| CH12-007 | Low | Chisel working speed falls back to generic 6 kph |

No Critical or High finding was identified: the acquisition, binding, depth
settings, soil effect, wear/service, repair, lay-up, failure recovery, resale
and NAV paths are present and have live consumers.

## Stale prompt caveats checked and refuted

- "the six-night cold-exposure cap is absent" — **false**: the constant exists
  and is enforced (`engine/machinery.ts:1684`,
  `engine/machinery-system.ts:2792`).
- "COMMON-01 (a second buy ... is not refused) remains open" — **false on the
  provider surface**: `duplicateEquipmentAcquisition` refuses with
  `DUPLICATE_EQUIPMENT` at `tools/registry/machinery.ts:1006,1880`. The remaining
  gap is engine-only (CH12-004).
- "USED-BASIS is Medium" — the used purchase basis is still the new price
  (`tools/registry/machinery.ts:1208-1214`), but the resulting used NAV is
  ≈304,500¢ and repairs re-price from the same basis; it is an economic
  deterrent, not a state-corruption defect, so it is recorded as a note rather
  than an open finding.

## Not verified / limitations

- No fixed-seed 365-day run was executed, so terminal state, cash path,
  harvest/replant timing and year-2 repetition are reasoned from source, not
  observed.
- Profitability is **not** claimed. Per-pass cost arithmetic (~18,200¢ fuel,
  ~960¢ booked wear, 180,000¢ service at condition 60) is a source derivation,
  not a runtime ledger reconciliation.
- Auction noise is seeded and can only be observed with a fixed-seed probe;
  the deterministic bands were verified in source.

## Report hygiene

- Existing placeholder files in this folder were overwritten.
- No `prior/` or `probes/` subdirectory existed; none was created.
- No source, test, catalog, config or `lat.md/` file was modified.

## Post-implementation verification (2027-01-02)

The original audit read-only checks above remain the audit record. After
implementing CH12-001..007, the following narrow checks were run against the
working tree:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts` | **Pass** — 38 pass, 0 fail (94 expects) |
| `bun test tests/unit/v6-markets-storage.test.ts` | **Pass** — 13 pass |
| `bun test tests/unit/engine/p0-machinery-integrity.test.ts` | **Pass** — 8 pass |
| `bun test tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts` | **Pass** — 2 pass |
| `bunx biome check --write <touched source/test files>` | **Pass** (3 files formatted; remaining 12 warnings are pre-existing lint warnings) |
| `bun run catalog` | **Pass** — catalog schema check, 36 machines / 10 starting fleet |
| scoped `tsc --noEmit` over the touched files (temporary tsconfig, removed) | **Pass** — exit 0 |

New regression tests added in `equipment-chisel-plow-12ft.test.ts`:

- `CH12-001`: an overdue 375-day `cultivator_depth` stamp raises the tractor
  tank draw by the shared 3% calibration uplift versus a fresh stamp.
- `CH12-002`: the status projection's chisel `acresPerHour` equals the
  `createOperationWorkOrder` plan `areaRateAcH` and explicit published rates
  (planter 16-row = 9) are unchanged.
- `CH12-003`: the published 2200 kg catalog weight applies; a zero configure
  weight is floored to 2200 kg; an explicit 4000 kg configure wins.
- `CH12-004`: engine `buyMachine` throws `duplicate equipment` for an owned
  chisel and still purchases a new equipment id.
- `CH12-005`: replaying the same till order does not re-apply residue or
  compaction; a distinct second order does apply a second pass.
- `CH12-006`: a completed till appends one bounded `tillageHistory` row with
  depth, passes and seedbed quality (bounded to 8 entries).
- `CH12-007`: the published 8 kph chisel speed drives the capacity plan; a
  null speed row keeps the 6 kph fallback.

### Artifact notes

- Catalog data changed (`catalogHash` moved), so committed golden/reference/API
  manifest artifacts that embed catalog-derived chisel capacity are stale. They
  were not regenerated.
- No whole-repo type check, full test suite, build or benchmark was run.
- No fixed-seed 365-day runtime probe was run; economic profitability remains
  unprobed.
