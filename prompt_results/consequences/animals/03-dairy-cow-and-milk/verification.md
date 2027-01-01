# Verification — dairy cow and milk

Static, source-derived verification in this pass against the current `src/` and `lat.md/` tree. **No runtime probe was executed.** No tests, lint, typecheck, `lat check`, full checks or live providers were run (per the task's non-re-probed rule).

## Non-re-probed statements

- The prompt's default run identity was **not** executed in a dispatcher; all behavioural claims are `source-verified` only.
- No fixed-seed public-dispatcher probe was authorized, so no `runtime-probed` evidence appears in this report.
- Replay and year-boundary assertions below are **source-derived invariants**, not measured transcripts.
- No `tests/`, `src/`, catalog, config or `lat.md/` file was modified by this audit.

## Source-derived checks

| Check | Result |
|---|---|
| Prompt-cited source anchors | 86 checked, 86 present in the current tree; 0 missing |
| Cited source files | all present |
| `lat.md` design readings | `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md`, `CHANGELOG.md` read |
| Zero-caller symbol anchors | 1: `milkResponseToFeedKg` (validity/metamorphic only; M6) |
| Non-exported prompt anchors | `scenario.ts#LIVESTOCK`, `scenario.ts#STRUCTURES` — internal module consts consumed by `buildStartingState` (expected) |
| `MILK_SCC_THRESHOLDS` | `{elevated: 200, mastitis: 250, limit: 750}`; collect passes `sccLimit: 400` (H3) |
| `TANK_TEMP_*` | target 3, safe max 4, full dump 9, rise 3/tick, recovery 1.5/tick, ambient 20, passive 0.12·gap (max 4) |
| `CALIBRATED_DAIRY` | 305-day lactation, 60-day dry-off → dry-off day 245; SCC reject 750,000 cells/mL |
| `milkHold` | `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays = 14` × `PHASES_PER_DAY = 4` = 56 ticks |
| Antibiotic withdrawal | `ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMaxHours = 96` → `round(96/24*4) = 16` ticks (4 days) |
| Bulk tank | `BULK_TANK_CAPACITY_L = 2000`; `MILK_KG_PER_L = 1.03`; `bulkTankOccupancyLitres` derives occupancy from unsold lots + herd buckets |
| Outlets | `processor` ceiling 1.25; `donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral` ceiling 1.0; all share `milkOutletBlock` |
| Caller override keys | `grade`, `premium`, `premiumPath`, `gradeOverride`, `sccOverride`, `priceCents`, `outletOverride`, `buyer` echoed, never applied |
| Opening state | `LIVESTOCK = [H-001 layer]`; `STRUCTURES` includes `water_system`; no dairy parlor/tank in opening fleet; `facility_dairy_freestall_medium` (300) / `facility_dairy_freestall_large` (600) |
| Herd caps | `HERD_HOUSING_CAPS.dairy_cow = 40`; buy-side min 6, max 40 (`HERD_MIN_CAPACITY_CAPS` / `HERD_CAPACITY_CAPS`) |
| Catalog `dairy_cow` | 22 kg feed/head, 80 L water/head, 25 product units/head, 25 kg manure/head, 200000 c/head, products `[milk, beef-calf, cull-cow, manure]` |

## Anchor resolution table

All listed symbols were located by exact name (`\b`) in the file shown.

| Anchor file | Symbols verified |
|---|---|
| `src/farmbench/catalog/animals.ts` | `loadAnimalCatalog`, `parseAnimalCatalog` |
| `src/farmbench/catalog/schemas.ts` | `ANIMAL_IDS` (includes `dairy_cow`) |
| `src/farmbench/engine/scenario.ts` | `LIVESTOCK`, `STRUCTURES`, `buildStartingState` |
| `src/farmbench/engine/state/herd-state.ts` | `HerdState` |
| `src/farmbench/engine/livestock-constants.ts` | `HERD_HOUSING_CAPS` |
| `src/farmbench/engine/dairy-operations.ts` | `dailyMilkKg`, `lactationCurveFraction`, `missedMilkingFactor`, `milkCollectValueCents`, `shouldDryOff`, `dryOffEconomics`, `rebreedingStatus`, `mastitisSccUplift`, `milkGrade`, `milkSccDiscountFactor`, `deriveMilkComponents`, `milkComponentPricing`, `MILK_SCC_THRESHOLDS`, `dairyTankTick`, `nextTankTempC`, `headWeightedTankTempC`, `tankCoolingOk`, `TANK_TEMP_SAFE_MAX_C`, `TANK_TEMP_FULL_DUMP_C`, `tankDumpNotice`, `tankDumpShare`, `milkSpoilageShare`, `bulkTankObservation`, `bulkTankCoolerCapacityCPerTick`, `coolerForHerdWithTank`, `COOLER_SERVICE_COST_CENTS`, `milkSettlementValueCents`, `milkSettlementMultiplier`, `dumpedMilkLossCents`, `milkOutletBlock`, `MILK_ALTERNATE_OUTLETS`, `MILK_OUTLET_DISPOSAL_COST_CENTS`, `milkPayableCeiling`, `aggregateMilkLotQuality`, `blendMilkSettlementMultiplier`, `createDairyProductSpill`, `cleanDairyProductSpill`, `consumeDairyIncidentTick` |
| `src/farmbench/engine/livestock-cohorts.ts` | `dairyPerCow`, `advanceDairyCows` |
| `src/farmbench/engine/livestock-breeding.ts` | `milkResponseToFeedKg` |
| `src/farmbench/engine/herd-health-programme.ts` | `HEALTH_TASKS`, `runHealthDiagnostic`, `dueHealthTasks`, `healthProgrammeCoverage` |
| `src/farmbench/engine/livestock-disease.ts` | `DAIRY_ADDED_PATHOGENS`, `advanceHerdDisease`, `herdQuarantined` |
| `src/farmbench/engine/livestock-reportable.ts` | `dairyHpaiMilkHoldTicks`, `applyDairyHpaiMilkHold`, `milkHoldStatus` |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts` | `sellLivestockProduct`, `speciesForLivestockProduct`, `PRODUCT_PRICE_ARGS`, `buyLivestock` |
| `src/farmbench/engine/livestock-health.ts` | `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `recordTreatment` |
| `src/farmbench/engine/livestock-sale-gate.ts` | `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES` |
| `src/farmbench/engine/food-safety.ts` | `lotConsumptionBlock`, `LotWithdrawalProbe`, `sharedOutletLotBlock` |
| `src/farmbench/engine/care.ts` | `careStatus`, `herdIsNeglected`, `penCleaningDueDays`, `daysSinceBedding` |
| `src/farmbench/engine/livestock-welfare.ts` | `herdWelfare`, `welfareBand`, `welfarePremiumMultiplier`, `procedureSaleMultiplier` |
| `src/farmbench/engine/livestock-value.ts` | `removeHeadAndValue` |
| `src/farmbench/engine/observe.ts` | `buildObservation`, `HerdObservation` |
| `src/farmbench/engine/ledger.ts` | `postLedgerEntry` |
| `src/farmbench/engine/scoring.ts` | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` |

## Live-path callers (source-verified)

- Night dairy tick: `livestock.ts#run` → `livestock-tick.ts#advanceHerdForTick` → `dairyTankTick`, `nextTankTempC`, `tankDumpShare`, `mastitisRiskFromMissedMilking`, `mastitisRiskFromBedding`, `mastitisSccUplift`, `productUnitsPerHead`, and the per-herd update.
- `coolerFailure` is `isEventActive(state.events, 'cooler_failure', ticks) || !powerAvailable(state)`; the `cooler_failure` event exists in `catalog/data/events/events.json` and is priced in `events-breadth.ts`.
- Hold: `advanceHerdDisease` calls `applyDairyHpaiMilkHold(infected, currentTick)` only for `high_path_ai` on `dairy_cow`; `advanceHerdForTick` passes `currentTick`.
- `milkHoldStatus` is consumed by `livestockProductGateBlock`, `get_dairy_status`, `observe-views.ts`, `registry-livestock.ts` collect, and `animal-care.ts`.
- `milkOutletBlock` is consumed by `sellLivestockProduct`, and it re-uses `sharedOutletLotBlock` (food safety).
- `dairyProductSpill`: `machinery-system.ts` (`settleMachineSpills`) calls `createDairyProductSpill` / `cleanDairyProductSpill` from persisted machine spill sources.
- `dueHealthTasks` / `herdHealthAlerts` are surfaced through `observe-views.ts` into `buildObservation`.

## Replay and year-boundary assertions (source-derived)

| Assertion | Source basis |
|---|---|
| Replay of `advanceHerdForTick` is deterministic given the same seed/clock/state | all draws go through `uniform`/`rngPhaseCoordinate` with `(seed, stream, day, phase, herdId)`; nothing uses wall clock |
| Night dump posts once per tick, not per phase | `finalizeHerdTick` is called once per `advanceHerdForTick`; the dump share is derived from the persisted `tankTempC` |
| Treatment and hold gates survive a year rollover | `withdrawalTicksRemaining` compares `startedTick + withdrawalTicks` to `currentTick`; `milkHoldUntilTick` is absolute ticks; `clock.ts` increments `yearIndex` without touching livestock |
| `lactationDay` is monotonic across the year boundary | `advanceHerdForTick` increments from persisted `herd.lactationDay`, never from `clock.day` |
| `taskIsDue` crosses the year boundary | `absoluteDay(yearIndex, day) = yearIndex*365 + day`; next due date computed in absolute days |
| A second lactation is reachable within 730 days | `advanceHerdGestation` resets `lactationDay=0` at calving and the calving branch resets `scc=80`, `mastitis=0` |
| No silent SCC/mastitis reset at rollover | no year-conditional reset of `scc`/`mastitis` exists in `livestock-tick.ts` (only `resetColostrumForYear`) |
| Cash / NAV conserve at sale | `livestockSaleBookValueEntries` pairs the proceeds debit with the removed inventory book value; `milkCollectValueCents` is ledger-neutral |
| Spill cleanup is once-keyed | `dairy-product-spill-cleanup:<sourceId>` once key checked before any posting |

## Known non-verifiable items

- No dispatcher transcript means the exact NAV deltas, first-failure timings and per-seed economic sign are not measured.
- `realism_v1` extra seams (per-cow `dairyPerCow`/`advanceDairyCows`, food safety) were read but not exercised.
- The `M4` laundering path, `M1` per-lot spoilage age, `M2` parlor capacity and `M7` fire scope were confirmed as gaps from source only.

## Post-implementation verification

All findings were implemented and exercised against the current tree with `bun` tests (no golden/reference regeneration was run).

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/dairy-consequences.test.ts` | **25 pass / 0 fail** — end-to-end regressions for H1–H4, M1–M7, L1–L2 |
| `bun test tests/unit/engine/livestock-dairy-depth.test.ts` | **16 pass / 0 fail** |
| `bun test tests/unit/entity-readiness/animals-dairy-cow.test.ts` | **23 pass / 0 fail** |
| `bun test tests/unit/entity-readiness/equipment-milking-parlor.test.ts` | **all pass** (parlor fixtures raised for the herd-head rule) |
| `bun test tests/unit/engine/enh-parlor-sessions.test.ts` | 5 pass / 1 pre-existing `laidUp` fixture failure (`layUpYearIndex` unset, unrelated) |
| `bun test tests/unit/engine/livestock-tank-gate.test.ts tests/dairy-observation.test.ts tests/helper-wiring.test.ts` | **all pass** |
| `bun test tests/unit/entity-readiness/workers-milker.test.ts` | **24 pass / 0 fail** |
| `bun test tests/unit/tools/wave-a-value-added.test.ts` | **all pass** after updating processed-good price expectation for M4 |
| `bun test tests/unit/tools/registry-inventory.test.ts` | `get_dairy_status` accepted; remaining failure is 4 pre-existing tool names (`dispose_refused_lot`, `dispose_residue_failed_lot`, `get_bee_spray_status`, `manage_pickup`) |
| `bun test tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` | 33 pass / 2 pre-existing failures (`BT-02` unit comparison, `BT-04` hot-day tank) unrelated to these changes |
| `./node_modules/.bin/biome check` (15 touched files) | **0 errors**, 18 pre-existing warnings (shadow/optional-chain) |
| `lat check` | no dairy-related errors; repo-wide 239 pre-existing errors unrelated to this report |
| `bun run types` | **Blocked by environment**: after ~26 min `tsc` aborted with `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory` at ~4 GB heap; a narrower `tsc -p` over the touched dairy files also failed to finish within 240 s. No type diagnostics were emitted before the abort. |

### Verified behaviours (new regression evidence)

- `dairy-consequences.test.ts` drives the public tools `manage_livestock`, `cull_livestock`, `sell_product`, `manage_dairy`, `get_dairy_status` and the engine helpers `bulkTankObservation`, `headWeightedTankTempC`, `dairyPerCow`, `updateLivestock`, `processValueAddedBatch`, `seedHerdIncidentsFromEvents`.
- H1: a hold recorded before culling the last head still returns `MILK_HOLD` on the orphaned lot; an expired hold settles.
- H2: a 6 °C tank settles at exactly 0.6× the cool settlement (one haircut) and a 9 °C tank refuses.
- H3: 600k SCC collects; 760k SCC dumps; per-cow default aligned to the 750 ladder.
- H4: a 1-head 12 °C herd plus 39 cool heads yields the hottest 12 °C authority; a cool herd's collect sees a warm sibling tank.
- M1: a day-1 lot can spoil while a fresh milking is on the same tank; a same-day lot is 0.
- M2: a 40-head herd cannot use a 6-stall parlor; a 6-head herd fits and the round session releases.
- M3: spill quarantine stamps a newly collected lot; `sell_product` returns `LOT_QUARANTINED`; `clean_spill` clears it.
- M4: a discounted milk lot produces a discounted cheese lot and lower sale revenue.
- M5: SCC 300 emits `dairy:<id>:scc_mastitis`; SCC 100 emits none.
- M6: a feed shortfall scales product units; a full ration preserves the baseline.
- M7: a fire incident produces a bounded head loss, out-of-service tank/parlor, and milk-lot quarantine; `repair_fire` clears the quarantine.
- L1: `milk_screen` posts one 1200c fee, refuses a same-phase repeat, and a paid clear opens collect.
- L2: `get_dairy_status` exists as a `'*'` read tool and reports `dumpShare` at night; `manage_dairy` stays `M/A/E`.

### Artifacts not regenerated

Per the task guardrails no golden or reference artifact was regenerated. Adding the standalone `get_dairy_status` read tool makes `src/farmbench/api-manifest.json` and any golden/reference manifest that enumerates the provider tool surface stale; comparability of those generated artifacts is limited to the pre-change tool union until `bun run api:manifest` (or the project's equivalent regeneration) is run by the maintainers.
