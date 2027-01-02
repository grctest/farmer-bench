# Verification — pull-type sprayer (60 ft)

Re-derived from current source on 2026-12-29. Evidence class **source-verified**;
no runtime probe was executed (no dispatcher probe authorisation). The anchor
table below remains an anchor-resolution record only; the substantive
verification is in the stage documents and `findings-and-fixes.md`.

## Method

- Read the design docs the prompt names (all non-test `lat.md/*.md` that the
  prompt lists, plus root `README.md` and `CHANGELOG.md`). `plans/` and
  `deferred/` were not consulted.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night →
  `buildObservation` → ledger/scoring → `assertStateInvariants`.
- Followed every named helper to its callers (including for dead constants).
- Evidence classes: `source-verified` (all current claims), `committed-artifact`
  (tests referenced, not relied on as proof), no `runtime-probed`, no
  `historical` claims used to establish current status.

## Recorded scenario for any future probe

- seed: `'7'`
- ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts`)
- opening: `buildStartingState(catalog)` — 40-acre proving-farm lease with
  starting fleet `sprayer_pull_60ft` (condition 60, 0 h, 800,000¢ anchor) and
  `utility_tractor_75` (condition 65, 3200 h)
- horizon: 365 days, 4 phases/day

## Checks performed (source-verified)

| Check | Result |
|---|---|
| Exactly one catalog entry for `sprayer_pull_60ft`, with 2,200,000 / 1,155,000 / 49,500, lead 7, 75 hp, 18.3 m, 7 ac/h, `spray` capability | verified |
| `spray` in `EQUIPMENT_OPERATIONS`; exactly one `spray_field` registry entry (duplicate tool names throw) | verified |
| Starting-fleet sprayer at condition 60 with 800,000¢ anchor; persisted NAV 600,000¢ after 25% haircut | verified (PTS-60-13) |
| 75 hp gate active only when an attachment is bound; bare tractor spray bypass | verified (PTS-60-01) |
| Boom width / 7 ac/h override the computed plan | verified |
| Sprayer calibration 180 days, `sprayerOverapplyPct` 15%, `overlapWastePct` 7.5% | verified |
| Calibration waste reaches chemical cost and crop efficacy | verified (PTS-60-04, -05) |
| Tractor fuel charging, no phantom sprayer tank (`fuel_capacity_l: null`) | verified |
| Wear formula, cold/mild factors (4 / 0.5), mud 2.5 / frozen 1.6 / forced 1.5 | verified |
| Breakdown cap, 100 h / 500 km service | verified |
| Repair quote/downtime/express/yard skill gate/parts delay | verified |
| Lay-up 8,500¢, boom drain, cold start 0.25, cold exposure 8%/night, 6 nights/yr | verified (PTS-60-09) |
| Spray→crop completion→agronomy/harvest; label/PHI/REI/plant-back/buffer gates | verified (PTS-60-02, -07) |
| Resale/auction/commission 3%/transport 15,000/relist 7,500/NAV count | verified (PTS-60-10, -13) |
| `assertStateInvariants` after invoke and every tick | verified |
| Fixed-seed 365-day run, profitability, second-year persistence | **not re-probed** |

## Not established

- No `bun test`, full check chain, or live model provider was run.
- No dispatcher probe: economic viability and second-year persistence are
  source-reviewed only.

## Report hygiene

- `src/`, `tests/`, catalogs, config and `lat.md/` were not modified.
- Only this report directory was written.

## Anchor resolution table (retained)

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | 3 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | 3 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 10 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | 12 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | 44 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | 11 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 17 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | 8 |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery.ts#configureToolEntries` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no | 2 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no | 2 |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | no | 2 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | 14 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | 14 |
| `src/farmbench/engine/calibration.ts#sprayerOverapplyPct` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibration.ts#overlapWastePct` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | 9 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | no | 9 |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 10 |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | yes | yes | yes | 6 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no | 2 |

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/season-workflows.md` | yes |

## Summary

- Anchors checked: 43
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 5
- lat.md references unresolved: 0

---

## Implementation verification (2027-01-02)

Commands run against the fixed tree (targeted only; no whole-repo runs):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts` | **30 pass / 0 fail** (73 expect calls). Includes new `PTS-60-01..09` regressions and updated `SPS-60-*` acceptance tests. |
| `bun test tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts` | **15 pass / 0 fail** (shared sprayer-hygiene suite; bare-field fixtures updated for the crop-stand gate). |
| `bun test tests/unit/entity-readiness/contractors-custom-spraying.test.ts` | **20 pass / 0 fail** (F0 fixtures updated for the crop-stand gate). |
| `bun test tests/strict-policy-gates.test.ts` | **8 pass / 0 fail** (strict ticket fixture updated for the crop-stand gate). |
| `bun test tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts` | **16 pass / 1 fail** — remaining failure is the unrelated pre-existing `FB-SP-03` `UNKNOWN_ID` for `glyphosate` (not touched by this work). |
| `bun test tests/unit/entity-readiness/workers-spray-hand.test.ts` | **30 pass / 1 fail** — remaining failure is the unrelated `SH-04` `enablingTool` assertion (not touched by this work). |
| `bunx biome check tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts` | clean after `--write` |
| `bunx biome check <all touched files>` | no new biome errors introduced by this work (remaining diagnostics are pre-existing in shared files) |

### Files changed by this implementation

- `src/farmbench/tools/registry-work-orders.ts` — `createSprayWorkOrder`: `NO_CROP` stand gate; catalog `kind` sprayer identity.
- `src/farmbench/engine/machinery-system.ts` — overlap-only night waste for overdue sprayers, RTK-keyed overlap stamp, sprayer-calibration overdue guard, per-winter lay-up charge, `isSprayerMachine` kind check.
- `src/farmbench/engine/scheduler/index.ts` — sprayer attachment condition scaling and `sprayerMachineId` attachment resolution.
- `src/farmbench/engine/crop-operations.ts` — sprayer-machine calibration authority + calibrated no-RTK overlap charge at completion.
- `src/farmbench/tools/registry/machinery-logistics.ts` — once-per-interval calibration idempotency.
- `src/farmbench/tools/registry-work-order-activation.ts` — catalog `kind` sprayer resolution.
- Tests: `tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts`, `tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts`, `tests/unit/entity-readiness/contractors-custom-spraying.test.ts`, `tests/strict-policy-gates.test.ts`.

### Not established

- No 365-day fixed-seed economic run was executed (compute limits).
- Golden/reference artifacts were not regenerated; no golden files were touched.

### Final re-verification (2027-01-02)

- `bun test tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts` → **30 pass / 0 fail** (73 expects), re-run after final edits.
- `bun test tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts` → **15 pass / 0 fail** (46 expects), pollinator/hygiene coverage for PTS-60-07.
