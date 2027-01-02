# Verification

Re-verification on 2026-12-29 against the current `src/`, `tests/` and
`lat.md/` tree. No `bun test`, full check chain or live model provider was run.
No fixed-seed dispatcher probe was executed (no operator authorization), so no
claim in this report is `runtime-probed`.

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `field-cultivator-15ft-audit-2026` |
| Ruleset | `realism_v1` (the sole ruleset; `resolveRunConfig` pins it) |
| Difficulty / observability | `standard` / `full` |
| Opening scenario | canonical `buildStartingState(catalog)`; field `F-001` (40 ac, 200 m × 809 m), fleet tractor `row_crop_tractor_150` (150 hp, 14 L/h, 250 L), fleet cultivator at condition 60 |
| Horizon | 365 days, plus a second-year repeat for persistence reasoning |
| Runtime probe | **not performed** |

## Evidence classes

- `source-verified` — read from current `src/` and `lat.md/`.
- `committed-artifact` — a test present in the tree
  (`tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`, 33
  tests in 15 `describe` blocks, covering FC-01..FC-14). Not executed in this
  pass.
- `historical` — prior audit notes; used only as claims to re-check.
- `runtime-probed` — **none**.

## Symbol sweep (current tree)

| Symbol | File | Exported | Occurrences in `src/farmbench/` | Live caller |
|---|---|---|---|---|
| `parseEquipmentCatalog` | `catalog/equipment.ts` | yes | 4 | catalog loader |
| `EQUIPMENT_OPERATIONS` | `catalog/equipment.ts` | yes | 6 | schema / coverage validators |
| `buyMachine` | `engine/equipment-acquisition.ts` | yes | 3 | `buy_machine` tool |
| `leaseMachineCostCents` | `engine/equipment-acquisition.ts` | yes | 5 | `lease_machine` tool |
| `machineryToolEntries` | `tools/registry/machinery.ts` | yes | 5 | `TOOL_REGISTRY` |
| `applyMachineWear` | `engine/machinery.ts` | yes | 11 | machinery system |
| `weatherWearMultiplier` | `engine/machinery.ts` | yes | 6 | machinery system |
| `machineWorkRateFactor` | `engine/machinery.ts` | yes | 12 | scheduler, completion |
| `machineGrounded` | `engine/machinery.ts` | yes | 44 | activation, capability, status |
| `GROUNDED_CONDITION` | `engine/machinery.ts` | yes | 11 | work rate, grounding |
| `checkMachineConfigure` | `engine/machinery.ts` | yes | 5 | `configure_machine` |
| `machineHoursUntilService` | `engine/machinery.ts` | yes | 14 | status, scheduler |
| `breakdownHazard` | `engine/machinery.ts` | yes | 9 | machinery system |
| `repairDowntimeDays` | `engine/machinery.ts` | yes | 4 | repair quote |
| `repairQuoteCents` | `engine/machinery.ts` | yes | 12 | repair quote |
| `repairToolEntries` | `tools/registry/machinery-repair.ts` | yes | 5 | `TOOL_REGISTRY` |
| `configureToolEntries` | `tools/registry/machinery.ts` | yes | 2 | `TOOL_REGISTRY` |
| `createMachinerySystem` | `engine/machinery-system.ts` | yes | 8 | `systems.ts` |
| `runScheduledMaintenance` | `engine/machinery-system.ts` | no (internal) | 2 | machinery system |
| `applyMachineLayUp` | `engine/machinery-system.ts` | no (internal) | 2 | machinery system |
| `applyCalibrationConsequences` | `engine/machinery-system.ts` | no (internal) | 2 | machinery system |
| `applyMachineOdometer` | `engine/machinery-system.ts` | no (internal) | 2 | machinery system |
| `CALIBRATION_KINDS` | `engine/calibration.ts` | yes | 13 | calibration tool/engine |
| `CALIBRATION_INTERVAL_DAYS` | `engine/calibration.ts` | yes | 11 | calibration tool/engine |
| `applyFieldOperationCompletion` | `engine/crop-operations.ts` | yes | 11 | scheduler completion |
| `machineFuelBurnL` | `engine/machinery.ts` | yes | 6 | machinery system |
| `dieselQuoteCentsPerL` | `engine/machinery.ts` | yes | 9 | fuel/refuel paths |
| `buildObservation` | `engine/observe.ts` | yes | 17 | observation projection |
| `resaleValueAtCondition` | `engine/machinery.ts` | yes | 9 | appraisal/status |
| `auctionRealisedGrossCents` | `engine/machinery.ts` | yes | 4 | auction tools |
| `runTick` | `engine/tick.ts` | yes | 9 | phase driver |
| `postLedgerEntry` | `engine/ledger.ts` | yes | 517 | every paid action |
| `scoreFarmRun` | `engine/scoring.ts` | yes | 27 | run scoring |
| `assertStateInvariants` | `engine/state/invariants.ts` | yes | 29 | tick + dispatcher |
| `COLD_START_UPSET_PCT` | `engine/machinery.ts` | yes | 3 | cold-start risk |
| `COLD_WEAR_MULTIPLIER` | `engine/machinery.ts` | yes | 7 | wear factor |
| `lay_up_machine` (tool name) | `tools/registry/machinery-logistics.ts` | n/a (tool) | 9 | `TOOL_REGISTRY` |
| `fallbackArgKeysFor` | `tools/input-schema-fallbacks.ts` | yes | 7 | input validation |
| `applyMachineOdometer` | `engine/machinery-system.ts` | no (internal) | 2 | phase pass |

The four non-exported `machinery-system.ts` functions are internal Night/phase
hooks with live callers in `createMachinerySystem`; that they are not exported
is by design and is not reported as a finding (the prior report's F-01..F-05
were false positives on that point).

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/catalog/data/equipment.json` — present (cultivator row :330,
  starting fleet :1054)
- `src/farmbench/catalog/data/products/fuel.json` — present (diesel 120¢/L)
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/finance/obligations-night.ts` — present
- `src/farmbench/engine/fuel-pricing.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/physics.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-foundation.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/tillage-policy.ts` — present
- `src/farmbench/engine/transaction-friction.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/scheduler/work-orders.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery-auction.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/scheduler.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts` — present

## `lat.md` documents read

All non-test Markdown directly under `lat.md/`, plus root `README.md` and
`CHANGELOG.md`: `machinery-labor.md`, `catalog-loaders.md`,
`catalog-domains.md`, `catalog.md`, `crops.md`, `crop-operations.md`,
`land-water.md`, `weather.md`, `finance.md` (and `finance-night.md`),
`state-model.md`, `invariants.md`, `scheduler.md`, `season-workflows.md`,
`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`,
`scoring.md`, `persistence.md`, `consumer-welfare.md`,
`environmental-systems.md`, and the remaining top-level design notes.
`lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and
`deferred/` were not consulted for current status.

## Prompt-ledger re-checks

| Prompt caveat | Current status |
|---|---|
| COMMON-01 duplicate buy open | Tool layer closed (`DUPLICATE_EQUIPMENT`); engine layer still open → **FC-04** |
| COMMON-06 `recommendationId` | closed in `fallbackArgKeysFor` |
| COMMON-08 lay-up no-op | closed (`lay_up_machine` + explicit codes + 8,500¢ once) |
| Invariants only at effect/tick boundaries | closed (`dispatcher.ts:1660`) |
| F-EQ-02 odometer realism-only | closed (`applyMachineOdometer` unconditional) |
| Depth/weed-flush seam | closed (`tillPassQuality` / `tillWeedMultiplier` / `plantingSeedbedFactor`) |
| CAP-OBS width/rate | width published; speed/rate `null` → **FC-03** |
| Six-night cold exposure cap absent | closed (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`) |
| USED-BASIS Medium | confirmed → **FC-02** |

## Source-derived arithmetic (no runtime claim)

| Quantity | Derivation | Value |
|---|---|---|
| Opening cultivator full-condition basis | `600,000 × 100 / 60` | 1,000,000¢ |
| Opening cultivator resale | `1,000,000 × 0.60 × 0.75` (25 % haircut) | 450,000¢ |
| Used cultivator resale on purchase | `1,200,000 × 0.58 × (1 − 0.4 − 0.1) × 0.75` | 261,000¢ (FC-02) |
| Till capacity | `4.6 m × 6 km/h × 0.8 / 10` | 2.208 ha/h ≈ 5.46 ac/h |
| 40 ac productive hours | `40 / 5.459` | ≈ 7.33 h (×1.154 at c=60) |
| Tractor fuel per 40 ac | `7.33 h × 14 L/h` | ≈ 102.6 L |
| Delivered diesel price | `120 + 15` (no bulk tier at <500 L) | 135¢/L |
| Fuel cost per 40 ac | `102.6 × 135` | ≈ 13,850¢ |
| Wear per 40 ac, mild | `7.33 × 0.5 × 0.1` | 0.367 condition points |
| Wear per 40 ac, freezing | `min(5, 7.33 × 4 × 0.1)` | 2.93 condition points |
| Service cost at condition 60 | `repairQuoteCents(450,000, 40)` vs NAV gain `750,000 − 450,000` | 300,000¢ (floored at NAV gain) |
| Depth-gauge seedbed factor | `CULTIVATOR_DEPTH_SEEDBED_FACTOR` | ×0.8 while overdue |

These are arithmetic from current constants, not observed dispatcher results.
They are sufficient to establish defects (FC-02, FC-06) and to bound the
economics, but not to assert runtime success.

## Limitations

- No fixed-seed dispatcher probe; no terminal state, realised profit or
  leaderboard claim.
- No `bun test` or full check chain was executed, per the audit prompt.
- The committed acceptance test in
  `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts` was
  read, not run; FC-06 is therefore a source-arithmetic inconsistency claim.
- Audit scope: the 15 ft field cultivator and the systems that make it work.
  Whole-farm crop, harvest, livestock and labour management were not audited
  except where a till pass directly depends on them.


## Implementation verification (2027-01-02)

Commands run after implementing FC-01..FC-07 (targeted only; no full-suite
runs, no golden/reference regeneration, no `lat.md` change so no `lat check`):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts` | 36 pass, 3 fail (39 tests). The 3 failures are pre-existing/out-of-scope: `FC-04 lease return...` (×2) and `FC-06 no phantom fuel tank...` (refuel `TANK_FULL`), introduced by concurrent audits, not by this report's findings. |
| `bun test tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts -t "finding FC\|FC-03 the catalog\|FC-05 catalog"` | 10 pass, 0 fail (38 expect calls). Covers FC-01, FC-02, FC-03, FC-04, FC-05, FC-06, FC-07. |
| `bun test tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts` | 38 pass, 0 fail (shared-file regression check after the `publishedWorkingSpeedKph` / `machinePhysicsForOrder` / `buyMachine` edits). |
| `bun test tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts -t "equipment, labour"` | 1 pass, 0 fail (`buyMachine` caller unaffected). |
| `bun test tests/unit/engine/p0-machinery-integrity.test.ts -t "documented acquisition helpers"` | 1 pass, 0 fail (`buyMachine` caller unaffected). |
| `bun test tests/unit/v6-markets-storage.test.ts -t "equipment purchases record a tax basis"` | 1 pass, 0 fail (`buyMachine` caller unaffected). |
| `bunx biome check src/farmbench/tools/registry/machinery.ts src/farmbench/engine/crop-operations.ts src/farmbench/engine/equipment-acquisition.ts tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts` | 0 errors, 7 pre-existing warnings. |

Before the implementation edits the same test file ran 29 pass / 4 fail:
the FC-03 resale assertion expected 600,000 against source arithmetic 450,000
(FC-06 finding), plus the two out-of-scope failures above. After the edits the
only remaining failures are the two out-of-scope acceptance blocks.

New/updated regression tests (in
`tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`):

- `finding FC-01 ... an overdue cultivator_depth stamp raises the tank draw by the shared 3 percent`
- `finding FC-02 ... the used cultivator does not take a same-day >50 % write-down`
- `finding FC-03 ... workingSpeedKph and acresPerHour match the capacity plan`
- `finding FC-04 ... a second cultivator and an unqualified T2 purchase are refused`
- `finding FC-05 ... legacy 4 %/yr constants are gone and the single appraisal rate is live`
- `finding FC-07 ... a till order with no configure weight uses the catalog 2400 kg floor`
- `FC-03 the catalog resale anchor is the engine basis` (updated to 450,000 resale)

Runtime-probe limitation is unchanged: no fixed-seed 365-day public-dispatcher
run was executed, so the economic-result claim remains "not established".
