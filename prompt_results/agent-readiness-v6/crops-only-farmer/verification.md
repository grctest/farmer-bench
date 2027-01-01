# Verification

Re-derived on 2026-12-28 from the current `src/`, `lat.md/`, root docs and committed
reference artifacts. **No runtime probe was run** (no fixed-seed dispatcher probe was
authorized), so all claims are `source-verified` or `committed-artifact`.

## Method

- Read all non-test Markdown under `lat.md/` plus `README.md` and `CHANGELOG.md`; used
  `tool-catalog`, `tool-plumbing`, `tool-domains` as the implementation map.
- Followed `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`validateToolArgs`/
  `availableToolsForState`/`normalizeToolArgKeys` -> handler -> engine -> scheduler/Night ->
  observation -> ledger/NAV -> invariants for every stage in section 3.
- Searched for callers and contestation points (helpers vs registered tools, caller-priced
  fields, duplicate ids, once-keyed settlements, dead enabling-tool ids).
- Checked only current source; prior reports/notes (`CRO-01/03/04`) used as leads and
  re-verified.

## Frame

- Seed: not executed. Ruleset: `realism_v1` (single mode, `resolveRunConfig`). Difficulty:
  `standard`. Opening scenario: 40-ac `F-001` with two zones and `gridRef` (CRO-03).
  Horizon: 365 days (4 phases/day = 1,460 ticks), with the driver supporting multi-year
  repeats (`years = ceil(days/365)`).

## Source symbol anchors

The 33 anchors named by the prompt all resolve; additionally, the new/relevant symbols from
the implementation notes and this audit's probes resolve.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` | yes | yes | yes | 14 |
| `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` | yes | yes | yes | 12 |
| `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` | yes | yes | yes | 11 |
| `src/farmbench/engine/scheduler/work-orders.ts#isOrderCoverageComplete` | yes | yes | yes | 3 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | yes | yes | yes | 14 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | yes | 10 |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | 2 |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | yes | 9 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | 18 |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` | yes | yes | yes | 8 |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/run-config.ts#resolveRunConfig` | yes | yes | yes | 7 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | 17 |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | 3 |
| `src/farmbench/engine/scenario.ts#attachRealismZonesToField` | yes | yes | yes | 2 |

Additional symbols verified in this pass:

| Symbol | Role in this audit |
|---|---|
| `src/farmbench/engine/observe.ts#PERSONA_CRITICAL_OPPORTUNITY_IDS` | CRO-04 opportunity reservation |
| `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` | CRO-03 live standard grid truth |
| `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` | CRO-05 throwing guard |
| `src/farmbench/engine/spatial/grid-tick.ts#zoneSoilRowsForField` / `closeNightChunks` | CRO-05 callers |
| `src/farmbench/runner/lifecycle-drivers.ts#cropsOnlyOpeningState` | CRO-05 split-field zone copy |
| `src/farmbench/runner/lifecycle-drivers.ts#runCropsOnlyDriver` | persona driver |
| `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` | CRO-01 provisional 0.3 floor |
| `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` | CRO-09 climate omission |
| `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` | CRO-09 settlement counterpart |
| `src/farmbench/tools/registry/market-sale-redirect.ts` (line 76) | CRO-07 `lots[0].unit` |
| `src/farmbench/engine/crop-completion-harvest.ts:794` | CRO-08 `sell_grain` |
| `src/farmbench/engine/market-sale-paths.ts:117` | CRO-08 `sign_forward_contract` |

## Source files cited

All 28 prompt-cited files are present; the additional files listed above are present. No
cited file is missing.

## `lat.md` references

All 18 prompt-cited docs resolve, including `lat.md/runner-scripts.md#Stress packs and
scenario families`, `lat.md/validity-evidence.md#Coverage and methodology`,
`lat.md/error-model.md#Validation boundaries` and `lat.md/validity.md#Publication gates`.

## Source-verified defects (evidence derivations)

### CRO-05 arithmetic proof

- `scenario.ts#buildStartingState` gives `F-001` 40 acres and `buildOpeningStripZonesForField`
  produces `Z-01` 20 ac + `Z-02` 20 ac (sum = 40).
- `cropsOnlyOpeningState` sets `F-001` acres to 20 and creates `F-002` (20 ac) with
  `{...source}`; both keep the original 40-ac `zones`, `zoneSoils` and `gridRef`.
- `zoneStripsForField(field.grid, 20, [{acres:20},{acres:20}])` computes
  `weightTotal = 40 > 20 + 0.01` and throws `RangeError('zone acres 40 exceed field acres 20')`.
- `applyGridTickToState` -> `ensureFieldGrid` (marks all chunks dirty) -> `updateDirtyChunks`
  -> `zoneSoilRowsForField` -> `zoneStripsForField`; therefore the first tick of a standard
  crops-only run fails, and the Night close also fails once cropped.
- This is a source-derived impossibility, not a runtime observation.

### CRO-06 lot-resolution mismatch proof

In `markets-tool-sell-spot.ts`:
- `recordedLotId` (lien-guard block, line ~216) is the first lot where
  `productId === crop && quantity > 0`.
- `preflightLot` (line ~289) filters first for `storageStructureId === 'elevator'`, then
  falls back to first same-crop lot, and drives `deliveryDest`/`rankedDestinations`.
- settlement `lot` (line ~400) filters for
  `!enforceDelivery || storageStructureId === 'elevator' || storageStructureId === deliveryDest`.
Two same-crop lots in different locations therefore resolve differently across the gate and
the settlement.

### CRO-08 dead enabling-tool scan

A scan of every `enablingTool: '<name>'` literal in `src/farmbench/` against registered tool
names found unresolved ids: `sell_grain`, `sign_forward_contract`, `dry_batch`,
`reduce_bushels`, `reschedule` (plus out-of-scope hits `file_insurance_claim`,
`get_lifecycle_chain`, `sell_livestock`). `ENABLING_TOOL_NAME_ALIASES` only maps
`get_apiary_status -> get_apiary_quality`, so these stay unresolved.

### CRO-09 weather parity

- `w3-read-tools.ts#predictedHarvestMoistureFor` calls `dailyWeather(seed, day)` only.
- `crop-completion.ts#estimateHarvestMoisture` calls `weatherForRunDay({seed, climate, ...})`
  and the weather helpers accept `state.climate`. A non-default climate therefore gives the
  field-status forecast a different sequence from settlement.

## Runtime status

- No `runtime-probed` claims.
- `FARMBENCH_STRICT_SCHEMAS`, live provider calls, `bun test` and the full check chain were
  not run (per prompt instructions).
- `prior/` and `probes/` directories were absent and were not created or modified.

## Summary

- Prompt anchors checked: 33; missing: 0; zero-caller: 0.
- Additional symbols verified: 32.
- `lat.md` references unresolved: 0.
- Critical source-derived defect: 1 (`CRO-05`). High: 2 (`CRO-01`, `CRO-06`). Medium: 2
  (`CRO-07`, `CRO-08`). Low: 1 (`CRO-09`).
- Overall verdict: **Partially functional**; economic result not demonstrated; runtime not
  verified.

## Implementation verification (2026-12-31)

Target-scoped runs only, per the report's verification rules.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` | 10 pass, 0 fail (CRO-05 split zones/grid, CRO-06 shared lot resolver + lien/settlement, CRO-07 mixed-unit redirect, CRO-08 enabling-tool scan + haul verdict, CRO-09 climate-aware moisture forecast, CRO-01 band wiring + margin reconciliation) |
| `bun test tests/unit/w4-inputs.test.ts -t "redirect\|sell_product"` | 1 pass, 0 fail |
| `bun test tests/collateral-receipt.test.ts` | 6 pass, 1 fail in `lender observation slice` (`receiptedGrainCents`) — unrelated shared-file change from a concurrent implementation, not touched by this report |
| `bunx biome check <touched files>` | clean (warnings only) |

Touched source files checked by biome:
`src/farmbench/tools/registry/w3-read-tools.ts`,
`src/farmbench/tools/registry/market-sale-redirect.ts`,
`src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/engine/crop-completion-harvest.ts`,
`src/farmbench/tools/registry/markets-tool-sell-spot.ts`,
`src/farmbench/runner/lifecycle-drivers.ts`,
`tests/unit/agent-readiness-v6-crops-only-farmer.test.ts`,
`scripts/crops-only-reference.ts`.

### CRO-01 run blocker evidence

- The fixed-seed crops-only driver occupies 1,460 ticks for a 365-day year.
- Measured per-tick cost in this sandbox: ~4-6 s/tick (`endPhase` / `applyGridTickToState`
  CPU profile dominated by `cellDelta` → `uniform`/blake2 per cell), i.e. hours per seed.
- A seed-2 attempt exited early via bankruptcy after 272 ticks with `terminalNavCents`
  −703,037 before the background probe was stopped per operator instruction.
- No `docs/reference/crops-only-baseline.json` was written; `scripts/crops-only-reference.ts`
  is the committed generator and `DRIVER_BANDS.crops_only.referenceGenerator` names it.

No golden or reference artifacts were regenerated. Re-verified CRO-03 and CRO-04 remain
resolved (see `findings-and-fixes.md#implementation-status`).
