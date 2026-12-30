# Verification

Source-derived verification performed 2026-12-29 against the current `src/` and
`lat.md/` tree at `.git/refs/heads/main` =
`412ab859d65ce51726a7d079937577f6f7ede4d6`.

## Evidence contract

- **Runtime probe: none.** No fixed-seed public-dispatcher probe was authorized, so no
  runtime claim is made. This report contains **no** `runtime-probed` finding.
- **Tests/lint/typecheck/`lat check`/providers: not executed** (per prompt §1.5).
- All findings in `findings-and-fixes.md` are `source-verified`; catalog values are
  `committed-artifact`.
- `lat.md/tests/**` and `lat.md/.cache/**` were excluded from the design reading.
- `lat.md/plans/**`, `lat.md/deferred/**` and old audit text were not used as current
  truth.

## Static anchor resolution (prompt §3)

A mechanised read-only check resolved **88/88** anchors named in the prompt (file
exists and the named symbol occurs in the file; a `python3` substring check over
`src/`; it wrote no files).

Selected anchors and occurrence counts in `src/` (`*.ts`, excluding tests):

| Symbol | Occurrences |
|---|---|
| `advanceSpeciesChoresNight` | 3 |
| `advanceHatcheryNight` | 3 |
| `advanceLayerProgramNight` | 3 |
| `heatFactorForHerd` | 5 |
| `herdDiscipline` | 6 |
| `ammoniaPpmForHerd` | 6 |
| `meatChickenGrade` | 9 |
| `applyLateSaleDiscountCents` | 9 |
| `withProcessorSlotBooking` | 5 |
| `processorCapacityGate` | 3 |
| `processorDailyCapacity` | 2 |
| `processorDeliveryAcceptance` | 5 |
| `lotConsumptionBlock` | 18 |
| `livestockSaleGate` | 13 |
| `disposalCompoundCharge` | 3 |
| `advanceDisposalCompounding` | 4 |
| `removeHeadAndValue` | 25 |
| `livestockProductLotAmounts` | 5 |
| `computeNav` | 43 |
| `forcedLiquidationNav` | 6 |
| `scoreFarmRun` | 26 |

`lat.md/livestock.md` and `lat.md/livestock-systems.md` (the design readings) were
read in full; `lat.md/tool-catalog.md`, `tool-plumbing.md` and `tools.md` were read
as the implementation map, plus root `README.md` and `CHANGELOG.md`.

## Source-derived caller-chain checks

- `advanceHerdForTick` (`livestock-tick.ts`) calls `heatFactorForHerd`,
  `herdDiscipline`, `advanceHerdDisease`, `settleMortality` on the live tick; the
  broiler-specific `poultryHpaiDrawEnabled: true` is at the
  `advanceHerdDisease` call site (F-05).
- `runNightDomainPasses` (`labor-system.ts`) calls `advanceHatcheryNight`,
  `advanceLayerProgramNight`, `advancePredationNight`, `advanceSpeciesChoresNight`,
  `advanceHerdIncidentsNight` in that order.
- `send_to_processing` (`markets.ts`) calls `meatChickenGrade`,
  `processorDeliveryAcceptance`, `applyLateSaleDiscountCents`,
  `withProcessorSlotBooking`.
- `process_livestock` (`animal-care.ts`) calls `meatChickenGrade` and
  `applyLateSaleDiscountCents` on its `meat-chicken` path and `livestockSaleGate`
  **without** `allowImmatureLiveSale`.
- `cull_livestock` (`animal-care.ts`) calls `liveHeadSaleGateBlock`, which passes
  `allowImmatureLiveSale: true` by design; it does **not** refuse immature broilers.
- `rehome_livestock` (`animal-care.ts`) calls `removeHead` and posts a write-off
  without any `livestockSaleGate` call (F-03).
- `manage_livestock action=sell`/`auction` call `liveHeadSaleGateBlock`
  (`allowImmatureLiveSale: true`).
- `ammoniaPpmForHerd` appears only in `livestock-husbandry.ts` (definition and
  `herdDiscipline` caller) and reads `predation.beddingConditionPct`, not
  `speciesDetail.litterConditionPct` (F-01). `herdDetailView` publishes `ammoniaPpm`
  only for `feedlot`.
- `performSpeciesChore` `mortality_pickup` records no `dispose` care task (F-07).
- `feedConversionAtWeight` is passed into `meatChickenGrade` at
  `registry/markets.ts`, `animal-care.ts` and `registry-livestock-depth.ts`; its
  broiler output is bounded at `2.16` (`1.8 × 1.2`) ⇒ the `2.2`/`2.6` bands are dead
  (F-02).
- `settleMortality` calls `dailyMortality` with only head/condition/health/feed/water
  (F-08).

## Constants verified in source

`HERD_HOUSING_CAPS.broiler = 2500`; `HERD_CAPACITY_CAPS.broiler = 2500`;
`HERD_MIN_CAPACITY_CAPS.broiler = 300`; `BROILER_PHASES` cut-offs `21/42`;
`BROILER_GROWOUT_DAYS = 63`; `BROILER_MIN_MARKET_DAYS = 49`;
`BROILER_LATE_SALE_AFTER_DAYS = 14`; `COHORT_MARKET_WEIGHT_KG.broiler = 3.5`;
`MEAT_DRESSING_SHARE.broiler = 0.72`; `PROCESSOR_LATE_SALE_DISCOUNT_SHARE = 0.05`;
`LITTER_DECAY_PER_NIGHT = 2`; `LOW_LITTER_PCT = 40`;
`LOW_LITTER_HEALTH_PENALTY = 2`; `POULTRY_HPAI_ANNUAL_RISK = 0.001`;
`REPORTABLE_STANDSTILL_DAYS = 30`; `DEPOPULATION_INDEMNITY_RATE = 0.5`;
`AMMONIA_PPM_CAP = 50`; `AMMONIA_HEALTH_THRESHOLD_PPM = 25`;
`AMMONIA_HEALTH_PENALTY = 0.5`; `AMMONIA_MORTALITY_RATE = 0.0002`;
`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000`;
`HEAT_BANDS.intakeOnsetC = 32`, `intakeFloorC = 38`, `HEAT_INTAKE_FLOOR = 0.7`;
`GRADE_DISCOUNTS.{A=0,B=0.1,C=0.28,processing=0.6}`;
`DISPOSAL_METHODS.{render=1800c,compost=400c,bury=600c}`.

Catalog (`src/farmbench/catalog/data/animals/animals.json`, committed artifact):
`broiler` has no `weight_kg`/`min_weight_kg`/`max_weight_kg`, purchase price 400
cents/head, `daily_feed_kg_per_head 0.11`, `daily_water_l_per_head 0.22`,
`daily_manure_kg_per_head 0.03`, products `meat-chicken` + `manure`;
`facility_broiler_confinement_barn` exists with `design_head_capacity 120000`.

## Replay / idempotence assertions (source-derived)

- Every `postLedgerEntry` settlement described in Gate 9 carries either a once-key or
  a state-derived key: `PROCESSING-MISSED-PICKUP:<item.id>`,
  `MANURE-HANDLING:<herd>:<year>-<day>`,
  `herd-incident-clean:<herd>:<kind>:<year>:<day>:<phase>`,
  `disposalCompoundedMovementIds` entries `${key}@${clockOrdinal}` plus
  `HW-<herdId>-<ordinal>`.
- `invokeTool` idempotency key is a content hash of call arguments + phase + round.
- Replays of the same night cannot double-charge disposal (settled-key check
  short-circuits), nor double-heal a chore (`careTaskClaimedThisTick` /
  `lastChoreId` guard).
- `removeHeadAndValue` clamps to current head and `withUpdatedBatchCounts` apportions
  batch `birdCount` deterministically, so a duplicate removal request loses no head
  twice (second call sees reduced `head`).

## Year-boundary assertions (source-derived)

- `daysSinceBirth` advances by 1 per Night and is re-derived from absolute
  `placementYearIndex * 365 + placementDay` each Night for `broiler`.
- `disease.daysRemaining`, `treatment` withdrawal (tick-based), disposal clock
  (`yearIndex*365 + day`), chore intervals and `movement` ordinals all use absolute
  ordinals — no day-365 reset.
- A new cycle cannot inherit a clean slate from a retired herd:
  `migrateRetiredHerdStamps` runs inside `buy_livestock` restock.
- `lat.md/livestock-systems.md` and `lat.md/livestock.md` agree on the above, except
  F-05 (natural HPAI draw gating).

## Commands run (read-only)

`ls`, `cat`, `sed -n`, `rg`, `wc -l`, `head`, `tail`, and one `python3` anchor-presence
script. No writes occurred under `src/`, `tests/`, catalogs, config or `lat.md/`; the
only writes were to this report folder (existing stub files replaced, `prior/` and
`probes/` absent or untouched).

## Explicit non-re-probed statement

No runtime value (NAV, cash, head count, disease draw, grade) was observed by
execution. Every numeric claim above is read from the current source or the
committed catalog, and the report's verdicts are conditional on that static reading.
