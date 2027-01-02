# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree. No
dispatcher run was performed, and no source, test, catalog, config or doc file
was modified.

## Recorded audit scenario (for a future fixed-seed probe)

| Field | Value |
|---|---|
| Seed | `subsoiler-audit-2026` |
| Ruleset | `realism_v1` |
| Difficulty | `standard` |
| Observability | `full` |
| Opening scenario | canonical shipped opening (40-acre starting lease, 150 hp `row_crop_tractor_150` in the starting fleet, no subsoiler owned) |
| Horizon | 365 days (one crop year) |

## Method

1. Read the required `lat.md/` documents (all non-test Markdown directly under
   `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus
   `README.md` and `CHANGELOG.md`.
2. Walked the subsoiler from `TOOL_REGISTRY`: `providerVisibleTools` /
   `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
   `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
   scheduler/Night → observation → ledger/scoring → invariants.
3. Searched callers of every named helper and checked success, rejection and
   rollback paths.
4. Confirmed the closed-schema failures with a validation-boundary probe
   (`validateToolArgs` only — no dispatcher invocation, no state mutation, no
   RNG, no model provider).

## Source symbol sweep

All 45 prompt-cited symbols were confirmed present in the current tree.

| Anchor | Present | Exported |
|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes (internal declaration, live caller) |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes (internal declaration, live caller) |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes (internal declaration, live caller) |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes (internal declaration, live caller) |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes (tool `name` field) |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes |

Additional symbols read and traced (all present): `planDeepTillEffect`,
`planOperationCapacity`, `machineCapabilityVerdict`, `machineRepairQuote`,
`machineMaintenanceCostCents`, `machineServiceOverdue`, `machineLaidUpForYear`,
`machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`,
`repossessExpiredLeases`, `deepCompactionCarryover`,
`soilGradingQualityFactor`, `tillagePolicyFor`, `workWindowGateForOrder`,
`soilTrafficabilityReason`, `machineSaleQuoteCents`, `machineryAuctionQuoteFor`,
`auctionSettlement`, `schemaWithExtraArgs`, `validateToolArgs`,
`normalizeToolArgKeys`, `assertTillageSystem`.

## Validation-boundary probe (no dispatcher run)

Executed against the shipped registry in read-only form:

| Probe | Result | Class |
|---|---|---|
| `findTool('start_work_order').inputSchema.additionalProperties` | `false` | runtime-probed (validation boundary) |
| `start_work_order` properties containing `deepDepthCm` / `shankSpacingCm` | none (493 keys, 0 matches) | runtime-probed (validation boundary) |
| `validateToolArgs(start_work_order, { operation:'till', fieldId:'F-1', deepDepthCm:45, shankSpacingCm:30 })` | `ok:false` — "must NOT have additional properties" (×2) | runtime-probed (validation boundary) |
| `validateToolArgs(start_work_order, { operation:'till', fieldId:'F-1', depthCm:45 })` | `ok:true` at schema, then rejected by `planTillEffect` (`depthCm > 20`) | source-verified |
| `validateToolArgs(buy_machine, { equipmentId:'subsoiler', recommendationId:'REC-1' })` | `ok:false` — additional property | runtime-probed (validation boundary) |
| `findTool('lay_up_machine')`, `buy_machine`, `lease_machine`, `configure_machine`, `repair_machine`, `activate_work_order` | all provider-registered | runtime-probed (registry lookup) |

No `bun test`, full check chain or live model provider was run. No fixed-seed
dispatcher probe was executed, so no claim about end-to-end runtime success is
made.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md` | yes |
| `lat.md/machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md` | yes |
| `lat.md/crops.md`, `crop-operations.md`, `land-water.md`, `weather.md` | yes |
| `lat.md/finance.md`, `state-model.md`, `invariants.md` | yes |
| `lat.md/scheduler.md`, `season-workflows.md` | yes |
| `README.md`, `CHANGELOG.md` | yes |

## Stale caveat checks

| Claim in the prompt notes | Current source |
|---|---|
| Six-night cold-exposure annual cap absent | **Present**: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, enforced via `coldExposureCount` in `applyMachineColdExposure` |
| `assertStateInvariants` only at effect/tick boundaries | **Resolved**: runs post-invoke in `runner/dispatcher.ts` |
| `applyMachineOdometer` realism-ruleset only | **Resolved**: runs every phase outside the Night guard |
| `lay_up_machine` silent Night no-op | **Resolved**: provider-visible tool with explicit codes and one 8,500¢ posting |
| `recommendationId` admitted by `fallbackArgKeysFor` | **Contradicted**: `fallbackArgKeysFor` includes it, but `validationInputSchema`/closed schema for `buy_machine` does not; `validateToolArgs` rejects it (SUB-04) |
| Deep-till settings seam resolved | **Partial**: engine seam live; the public tool schema does not admit the arguments (SUB-01) |

## Limitations

- No fixed-seed 365-day dispatcher probe was authorised or executed, so
  profitability, terminal state and cross-year persistence are **not verified**
  at runtime.
- Arithmetic bounds (e.g. 1.2 ha/h ≈ 2.97 ac/h at 3 m × 5 kph × 0.8) are
  source-derived and cannot prove a dispatcher path succeeds.
- The schema-validation probe used the shipped registry module only; it did
  not mutate farm state.

## Implementation verification (2027-01-02)

Re-probed the findings against the current working tree after the
implementation pass. The validation-boundary results below supersede the
2026-12-29 boundary probes.

| Probe | Result |
|---|---|
| `validateToolArgs(start_work_order, { operation:'till', fieldId, deepDepthCm:45, shankSpacingCm:30 })` | `ok:true`; `invoke` returns `OK` and the order carries `effectData.kind === 'deep_till'`, `workingDepthCm:45`, `shankSpacingCm:30` |
| `validateToolArgs(start_work_order, { operation:'till', fieldId, deepDepthCm:200 })` | `ok:false` (schema maximum 60) |
| `validateToolArgs(buy_machine, { equipmentId:'subsoiler', recommendationId:'advice:missing' })` | `ok:true`; handler returns `UNKNOWN_ID` (no cash minted) |
| Deep relief at 45 cm / 30 cm, implement condition 100 vs 50 | `deepCompaction` 0.36 vs 0.4333 (worn unit leaves strictly more) |
| Machinery tick with overdue `cultivator_depth` stamp vs fresh stamp | tractor tank 75.28 L vs 76 L (overdue draws more) |
| `get_soil_report` on an undug field | `deepCompactionLayer: { status:'no-deep-compaction-layer', deepCompaction:null, reachBandCm:{min:25,fullAt:45} }` |
| `get_soil_report` with `deepCompaction:0.5` | `deepCompactionLayer: { status:'present', deepCompaction:0.5, ... }` |
| Deep-till capacity 30 cm vs 45 cm (3 m subsoiler) | `areaRateAcH` 2.965 vs 2.609 (deeper pass plans slower) |
| `buy_machine` subsoiler then `machineSaleQuoteCents` at +2 years | acquisition date stamped `(yearIndex, day)`; quote 675,000c → 607,500c; unstamped unit still prices > 0 |

Targeted test command:

- `bun test tests/unit/entity-readiness/equipment-subsoiler.test.ts` — **27
  pass, 0 fail** (19 original acceptance tests plus 8 new entity-readiness
  regressions covering SUB-01..SUB-07).

Related suites run for regression awareness (pre-existing failures from
concurrent edits outside this entity, not introduced by this pass):

- `bun test tests/unit/engine/enh-slice-28.test.ts tests/unit/engine/enh-slice-28b.test.ts`
  — 24 pass, 3 fail (scoring book-overlay + soil-quality basis).
- `bun test tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`
  — 74 pass, 3 fail (lease sweep + refuel `TANK_FULL`).
