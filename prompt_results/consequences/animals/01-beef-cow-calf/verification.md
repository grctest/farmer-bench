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
