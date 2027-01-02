# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Method

- Source-first: read `lat.md/` (all non-test Markdown), root `README.md` and `CHANGELOG.md`, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- Every `src/...ts#symbol` named in the prompt was resolved in the current tree (file present, symbol present, exported status recorded).
- No `bun test`, full check chain, model provider or fixed-seed dispatcher probe was executed.
- `src/`, tests, catalogs, config and `lat.md/` were not modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | line 191 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | line 8; `bale_straw` 22, `bale_forage` 25 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | line 49 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | line 159 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | line 252 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | line 166 |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | line 362 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | line 767 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | line 640 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | line 894 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | line 227 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | line 288 |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | line 1059 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | line 1090 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | yes | |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | line 266 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | **no** | module-private Night pass (line 2829) |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | **no** | module-private Night pass (line 2599) |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | **no** | module-private Night pass (line 1288) |
| `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | yes | yes | **no** | module-private Night pass (line 2721) |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | **no** | module-private every-phase pass (line 2518) |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | line 39 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | line 76 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | line 1645 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | line 925 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | line 1627 |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | line 1499 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | line 5509 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | line 493 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | line 2058 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | line 83 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | line 150 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | line 1408 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | line 256 |
| `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | yes | yes | yes | line 1363 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | line 1594 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | n/a | tool-name literal in `layUpToolEntry` |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | **no** | see above |

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/forage.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/fuel-pricing.ts` — present
- `src/farmbench/engine/transaction-friction.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-work-order-forage.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery-auction.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Arithmetic checks recorded (`source-derived`)

| Check | Result |
|---|---|
| Used baler NAV: `3,500,000 × 0.58 × (1 − 0.4 − 0.1) × 0.75` | **761,250¢** vs 1,837,500¢ paid (F-BAL-02) |
| Baler field capacity: `1.5 m × 6 kph × 0.8 ÷ (hectare conversion)` | positive `areaRateAcH` derived from the published width |
| Diesel delivered: `(120 + 15) × (1 − tier)` | 132.3¢ @500 L, 128.25¢ @1000 L, 135¢ @<500 L |
| Cold exposure ceiling: `min(8, severity × (4 + 0.25×16))` | ≤8%/night, ×0.8 night 2, ×0.667 night 3, capped 6 nights/yr |
| Auction realisation: `appraisal × (1 + noise)`, noise ∈ [−0.1, 0.1] | bounded to persisted NAV mark ×1.1 |

## Summary

- Anchors checked: 40
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported (module-private by design): 6
- lat.md references unresolved: 0
- Runtime probes executed: 0

## Post-implementation verification (2026-12-30)

Commands run against the shared working tree after the fixes in `findings-and-fixes.md`.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` | **PASS** — 35 pass, 0 fail, 133 expect() calls (includes new F-BAL-01..10 regressions: BALER-002, BALER-020..027) |
| `bun test tests/contractor-hire-recorded-only.test.ts` | Baling block **PASS** (2/2), haul/trucking **PASS** (3/3); 2 pre-existing unrelated harvest-contract tests fail (`ENABLING_TOOL_REQUIRED` for a no-catalog harvest and `OUTSIDE_HARVEST_WINDOW` on the starter clock) — not touched by this report |
| `bun test tests/unit/entity-readiness/contractors-equipment-dealer-regressions.test.ts` | EQD-08 (used NAV mark disclosed and anti-flip holds) **PASS** (2/2); 2 pre-existing EQD-05 tax-basis failures remain (`recordedPurchaseBasisCents` / `tax_basis:` cleanup), unrelated to the baler findings |
| `bunx tsc -p tsconfig.baler-tmp.json --noEmit` (scoped config listing the 17 touched src/test files) | **PASS** — exit 0, no diagnostics |
| `bunx biome check <17 touched files>` | **PASS** — 0 errors, 18 pre-existing warnings |
| `lat check` | Ran; my added links (`crops.md#Forage enterprise` → `baleSettingsQuantityFactor`, `MachineConfigureState`, `baleForage`) resolve. The repo-wide check reports 297 pre-existing errors in unrelated sections (e.g. `crops.md:53,61,173` stale links, long leading paragraphs); none point at the edited `crops.md` / `machinery-labor.md` sections |
| `bun -e` schema/policy probe | `lay_up_machine` `inputSchema.properties` = `{machineId, machine_id, structureId, structure_id, dry_run}` (no `daysUntilFreeze`/`fuelLitres`); `ignoredArgPolicyViolations` has no `lay_up_machine`/`configure_machine`/`hire_contractor` entry (32 pre-existing violations across unrelated tools) |

### Behavioral evidence per finding

- **F-BAL-01** — `hire_contractor { service: 'baling', fieldId, acres }` on a ready windrow returns `OK`, `effect: 'baled'`, `baleLotId` equal to the minted `FORAGE-*` lot, a `hay` inventory row, the windrow marked `baled`, no owned machine touched, and one contractor charge + one storage charge posted. A second hire on the same field or a field with no windrow returns `PREREQUISITE` with no charge and no lot.
- **F-BAL-02** — Buying the used baler (price 1,837,500¢) stamps resale 1,378,125¢ (= 0.75 × price, i.e. the used-sale haircut only) instead of 761,250¢, and `machineSaleQuoteCents` equals that resale. Anti-flip still holds (resale < paid).
- **F-BAL-03** — `requeueBlockedWorkOrder` yields `status: 'queued'`, `lastProgressTick: null`, `lastProgressHours: 0`; the existing once-keyed ledger reversal remains covered by BALER-019.
- **F-BAL-04** — `src/farmbench/engine/machinery-system.ts` no longer contains the dead `L-${order.id}` lookup; an uncalibrated baler docks the windrow quality exactly once (90 → 84.6 at settlement).
- **F-BAL-05** — `configure_machine { baleSize: 'square', baleDensityKgPerM3: 250 }` persists to `configure.baleSettings`, stamps the lot's `baleSettings`, and raises `quantityKg` (bounded). Density 9999 is refused `VALIDATION_ERROR` leaving the machine unchanged.
- **F-BAL-06** — A newly bought baler carries `calibrationDays.baler`; `calibrationOverdue('baler', stamp, day 0)` is false and true at +365 days.
- **F-BAL-07/08/09** — Verified by the static/behavioral tests named above (legacy constants gone; `fuelDeliveryCostCents(500, 100) === 56,350`; `netNavCents === repairQuote.netNavCents`; `lay_up_machine` schema clean).
- **F-BAL-10** — `checkMachineConfigure({ powerHp: 60, requiredPowerHp: 75, ... })` returns `requiredPowerHp: 75`, `offeredPowerHp: 60` with the reason naming both values.

### Not run (by instruction)

Full test suite, whole-repo `bun run types`, golden/reference regeneration (`golden:update`, `reference:year`, `api:manifest`), 365/730-day sweeps, builds, benchmarks, and any fixed-seed 365-day runtime probe. Golden/reference comparability impact is documented at the end of `findings-and-fixes.md`.

## Post-implementation audit regression fix (2027-01-02)

`implementArg` had been dropped from `implementIds` in
`src/farmbench/tools/registry-work-orders.ts#planOperationCapacity`, so a caller-named
attachment no longer resolved its catalog width/speed row and `BALER-004` regressed.
`attachmentArg` restored to the list; the catalog row is again authoritative over caller
`implementWidthM`/`speedKmh` (echoed in `ignoredArgs`).
`bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` -> 35 pass, 0 fail.
