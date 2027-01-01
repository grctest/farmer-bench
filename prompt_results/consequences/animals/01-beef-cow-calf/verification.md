# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. This pass performed **no runtime probe**, no tests, no lint, no typecheck, no `lat check`, no full check, and no live-provider call.

## Run identity and non-reprobe statement

| Field | Setting |
|---|---|
| Seed / repeats | `1`; `2` and `3` recorded as planned replay seeds but not executed |
| Ruleset | `standard` |
| Opening state | `buildStartingState` seeds layer `H-001`; beef enterprise requires `buy_livestock` |
| Observability / detail | `full` / `herd`; `individual` uses a full table for mammals |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730-day carry-over not executed |
| Authorized public-dispatcher probe | **None** — no exact call, seed, or hash was produced |

**Non-reprobe statement:** No runtime behavior, replay, or economic outcome was observed. Every statement in the report is derived from current source, catalog artifacts, or explicitly identified historical text. `survivorsAfterDays` is advisory and is not used as evidence of death, sale, or NAV.

## Source-derived checks

| Check | Result | Evidence class |
|---|---|---|
| `beef_cow_calf` catalog row and products | Present: `animals.json` id `beef_cow_calf`; products `beef-calf`, `cull-cow`, `manure`; feed 12 kg, water 50 L, purchase 150,000c | `committed-artifact` |
| Housing cap / minimum | `HERD_HOUSING_CAPS.beef_cow_calf = 40`; minimum batch 6 | `source-verified` |
| Gestation | `BREEDING_WINDOWS.cow.gestationDays = 283` | `source-verified` |
| Growth curve | `SPECIES_GROWTH_CURVES.beef_cow_calf`: wean 250, market 550, mature 650, feedConversionRatio 6 | `committed-artifact` |
| Opening herd | `buildStartingState` seeds only `H-001` (layer); no opening beef herd | `source-verified` |
| Public action availability | `manage_livestock` action table includes the audit actions; status/health tools require live livestock | `source-verified` |
| Shared sale gate | Live sale, cull, processing, movement, and product-lot paths consume the same persisted truth | `source-verified` |
| Shared disposal gate | `staleDisposalClock` + `disposalCompoundingPreview` + `advanceDisposalCompounding` use death movements and disposal care | `source-verified` |
| Observation fan-in | `buildObservation` includes `herdCare`, `herdHealthAlerts`, reserve alerts, disease fields, and disposition notices | `source-verified` |
| Ledger/NAV | `postLedgerEntry`, `livestockSaleBookValueEntries`, `settleHerdBookValue`, `computeNav` are present and wired | `source-verified` |
| `survivorsAfterDays` | Advisory helper only; not credited as settlement | `source-verified` |

## Source anchor checks (current tree)

| Anchor | Present | Current use |
|---|---|---|
| `src/farmbench/engine/scenario.ts#LIVESTOCK` | Yes, internal const | Opening-state builder; not exported |
| `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` | **Absent** | Superseded by live `allocateProportionalShares` (`livestock-reserves.ts:540`) |
| `src/farmbench/engine/livestock-reserves.ts#allocateProportionalShares` | Yes | Live allocation in `rollupCohortsHungerThirst` |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | Yes | Daily tick driven by `createLivestockSystem` |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | Yes | Night disease roll, prevalence, quarantine |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | Yes | Shared live/processing refusal gate |
| `src/farmbench/engine/livestock-processing.ts#calfCullGrade` | Yes | State-derived cull/calf grade |
| `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` | Yes | Night finance disposal writer |
| `src/farmbench/engine/observe.ts#buildObservation` | Yes | Observation snapshot fan-in |
| `src/farmbench/engine/scoring.ts#computeNav` | Yes | Read-only NAV projection |

## Source-derived year-boundary assertions

1. `resetColostrumForYear` clears only `newborns`, `calvesFed`, and `calvesMissed` when the stored birth year is older; it retains the adult cow's `healthPct`, `conditionScore`, disease, treatment, breeding, and movement state. It does not heal an adult cow.
2. `advanceHerdForTick` increments `daysSinceBirth`/`daysOpen` and writes condition; there is no year-day reset of those fields.
3. `recordCareTask` uses year/day stamps for last-fed/last-water/last-bedding/last-vet/last-inspection and `recentTasks`; the 20-entry cap is the durability defect F-02, not a rollover reset.
4. `advanceDisposalCompounding` uses an absolute clock ordinal (`yearIndex * 365 + day`) and persists `disposalCompoundedMovementIds`, with a per-herd high-water key; it survives rollover, subject to F-02's care-ring eviction of the *clearance* record.
5. `migrateHerdHealthStamps` migrates outstanding treatment windows, disease, `quarantineUntilDay`, evasion markers, and material-vector episode ids by absolute ordinal. `MATERIAL_VECTOR_MARKER_FRESH_DAYS` is a freshness window, not a permanent clearance.
6. `checkAnimalSaleAllowed` uses a day-based conversion that is one day late at the tick boundary (F-08); this is a withdrawal-duration defect, not a missing persistence field.
7. `newbornCare` computes bedding age from `clock.day` only (F-09); it reports 0/fresh at a year boundary even though `care.lastBeddingDay` persists.

## Replay and settlement assertions (source-derived, not executed)

- For a fixed state/seed, `advanceDisposalCompounding` checks the death movement/night key and the per-herd high-water key before posting; a repeated Night call must not post a second fine.
- `postOnceKeyedLedgerEntry` and `disposalEvasionFineOnceKey` provide ledger-level idempotence for the evasion fine; `postLedgerEntry` does not automatically dedupe ordinary care calls, so those are guarded at the caller (`careTaskClaimedThisTick`). `cleanIncidentLivestock` and `remediatePenLivestock` also post under phase-scoped once keys.
- `sellLivestock` checks `head <= herd.head`, removes head via `removeHeadAndValue`, and subtracts value from NAV; a second call cannot remove head that is already gone.
- `process_livestock` mints a lot only after state-derived wean/grade checks; `sell_product` then applies `lotFoodSafetyBlock`/`lotWithdrawalProbe` and `worstGrade`.
- `settleHerdBookValue` clamps book value downward after mortality (`min(advanced, herdValueAfterMortality)`), so a tick cannot re-inflate NAV.
- No source assertion can substitute for a runtime replay; the above are invariants to test in a later authorized probe.

## Prior audit reconciliation

See `findings-and-fixes.md` → “Resolved since prior audit”. The immediate prior 2026-12-28 findings F-01..F-08 all remain open; F-09 is added; the earlier placeholder's two anchor findings (`LIVESTOCK` export, `allocateSequentialShares` caller) are resolved/superseded.

## Non-reprobed caveats

- All nine current findings are source-verified defects; none is claimed as reproduced at runtime.
- The exact seed-1, seed-2, seed-3, 730-day, and `realism_v1` outcomes remain unmeasured.
- `lat.md/livestock.md` and `lat.md/livestock-systems.md` were read as design context, not as proof of live behavior; the implementation files above are the authority.
- No file under `src/`, `tests/`, configuration, `lat.md/`, the shared README, or other prompt folders was modified by this audit.

## Implementation verification (2026-12-30)

Every finding F-01..F-09 was implemented and its positive/negative regression pair added to `tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts`. Commands actually run and their results:

| Command | Result |
|---|---|
| `node_modules/.bin/biome check --write` on the 23 touched src/test files | 4 formatting fixes applied; final check: **0 errors**, 12 warnings (pre-existing shadow/noUnusedPattern warnings), 2 infos |
| `bun test tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts` | **19 pass, 0 fail** (59 assertions) — F-01..F-09 positive and negative pairs |
| `bun test tests/unit/entity-readiness/animals-beef-cow-calf.test.ts tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts tests/unit/w1-buy-livestock.test.ts tests/unit/engine/herd-health-programme.test.ts tests/unit/engine/livestock-husbandry-reproduction.test.ts tests/unit/engine/p0-livestock-integrity.test.ts` | **86 pass, 2 fail**; the two failures are outside this report's changed symbols: `fly season without a programme strikes; prevention holds` (sheep health margin) and `milk cold chain is state-derived; caller tankTempC cannot hide a warm tank` |
| `bun test tests/unit/w1-buy-livestock.test.ts` | **4 pass, 0 fail** (updated beef mature-purchase assertion + caller-age-ignored contract on `dairy_cow`) |
| `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts tests/unit/entity-readiness/workers-livestock-worker.test.ts tests/unit/engine/cold-wet-newborn-fixes.test.ts tests/unit/engine/winter-cold-readiness.test.ts tests/unit/engine/e2-husbandry-followups.test.ts` | **67 pass, 4 fail**; failures are in unrelated spend/wage/apiary-chain tests, not the F-01..F-09 code paths |
| `bun -e "import './src/farmbench/engine/livestock-nutrition.ts'"` | Blocked by a pre-existing runtime import-cycle TDZ in the shared tree (`ReferenceError: Cannot access 'COPPER_DOSING_PER_HEAD_CAP' before initialization` at `src/farmbench/engine/livestock-sale-gate.ts:107`). This cycle (`livestock-nutrition → grazing → housing → … → invariants-extra → species-husbandry → poultry → livestock-sale-gate → livestock-nutrition`) does not involve any file changed by F-01..F-09, and it blocks suites that import `livestock-nutrition` first (e.g. `tests/unit/engine/livestock-cohorts.test.ts`, `tests/unit/engine/livestock-husbandry-rewards.test.ts`, `tests/unit/w2-nutrition.test.ts`). |
| `node_modules/.bin/tsc --noEmit` (and a targeted `--ignoreConfig` run on the new test file) | **Blocked by environment**: neither run completed within a ~15-minute budget on this filesystem (no output emitted). Bun compiled and ran every touched module via the test suite (`19 pass, 0 fail`), and the one generic spread helper was separately type-checked in isolation with tsc. |

### Probe evidence (before/after)

- F-01: bought herd on day 1 Night → `avgWeightKg: 550`, `conditionScore >= 3`, `clinicalSick !== true`, sale gate not `CLINICAL_SICK`; a 250 kg control herd → `conditionScore 1.04`, `clinicalSick: true`, gate `CLINICAL_SICK`.
- F-02: disposed day-1 death with 20 later chores → `staleDisposalClock` null and no compounding cash change; undisposed death at day 8 → cash reduced once and Night replay is a byte-identical state.
- F-03: 40-point fire → 30 after Night 1, 22.5 after Night 2; 80 nights of decay removes the incident; `registerHerdIncident` returns the live incident unchanged.
- F-04: 6 beef heads / 60 kg feed / 100 L water at −5 °C unheated → `reserve:feed`, `reserve:water` (`manage_water`), `reserve:water-frozen` alerts; `domainObservationAlerts` emits `reserve:water` for 100 L water because the baseline is 50 L/head; well-stocked at 15 °C → none.
- F-05: layer programme completed, beef programme open → `get_herd_health_status(coveragePct)` for beef is 0; adding layer tasks leaves the beef number unchanged.
- F-06: tick probe on the bare assigned paddock vs the same herd with full fields → reserve 982 vs 992.8 after one Night; `paddockPastureIntake` returns 0 for a bare paddock and debits a full one.
- F-07: 9 Nights unbedded → `bedding` reason and positive health penalty; fresh day-7 bedding at day 9 → no penalty.
- F-08: 48-tick scoped treatment → `withdrawalUntilTick: 48`; blocked at tick 47, allowed at tick 48.
- F-09: day-350 stamp inspected year-2 day 5 → `beddingAgeDays: 20`, `beddingDry: false`; two-day-old stamp → `2`, `true`.
