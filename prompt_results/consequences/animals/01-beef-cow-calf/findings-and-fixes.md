# Findings and fixes

Re-derived from the current tree on 2026-12-29. All findings are **source-verified**. No runtime probe, test, lint, typecheck, `lat check`, full check, or live-provider call was run. The catalog row, products and growth curve are **committed-artifact** facts. The previous 2026-12-28 audit's F-01..F-08 remain open; one low-severity observation defect (F-09) is added.

## Severity-ranked findings

### F-01 — Critical — A healthy beef purchase becomes BCS 1 and `CLINICAL_SICK` on the first Night

- **Evidence class:** `source-verified` (catalog weight basis `committed-artifact`).
- **Files / symbols:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (leaves `avgWeightKg` and `daysSinceBirth` unset for `beef_cow_calf`); `src/farmbench/engine/livestock.ts#CALIBRATED_START_WEIGHT_KG` (uses `weanWeightKg` for non-feedlot growth species), `#CALIBRATED_CAP_WEIGHT_KG` (`marketWeightKg`); `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.beef_cow_calf` (`weanWeightKg: 250`, `marketWeightKg: 550`); `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (computes `baseCondition` from `avgWeightKg ?? startWeightKg` against `capWeightKg`); `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`; `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` (`conditionFloor: 2`); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (clinical check first); `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`.
- **Caller chain:** `buy_livestock` → new `HerdState` with no `avgWeightKg` or `daysSinceBirth` → first Night `createLivestockSystem` → `advanceHerdForTick` → `herdSufficiency` → `bodyConditionScore(250, 550) = 1` → `finalizeHerdTick`/`deriveClinicalSick` writes `clinicalSick: true` → every live outlet calls `livestockSaleGate`, which returns `CLINICAL_SICK`.
- **Persisted before / after state:** Before the first Night: `{head: 6, healthPct: 100, avgWeightKg: undefined, conditionScore: undefined, clinicalSick: undefined}`. After the first Night: `{avgWeightKg: ~250, conditionScore: 1, clinicalSick: true}` (250/550 = 0.4545 → BCS 1; `conditionOffset` cannot raise it above 1). The herd stays below the clinical threshold until the weight-derived ratio reaches 0.7 (≈385 kg).
- **Ledger / NAV effect:** No immediate cash entry is created by the bad state, but live sale, cull and processing are refused before cash/head removal; `cullQuoteForHerd` also sees `poorCondition` and returns the `open_cow` class with the low condition factor. On a 6-head herd this destroys first-season optionality and delays the first lawful sale by a substantial grow-out period.
- **Exact fix:** In `buyLivestock` (`registry-livestock-sales.ts`), set a mature-cow purchase weight and age for beef cow-calf (e.g. `purchaseWeightKg = DEFAULT_CULL_WEIGHT_KG.beef_cow_calf` or `SPECIES_GROWTH_CURVES.beef_cow_calf.marketWeightKg`, with `ageDays = BREEDING_WINDOWS.cow.minAgeDays`), or make `herdSufficiency` compare the herd against a species-appropriate mature target rather than the weaned-calf start. Do not fix this by weakening `deriveClinicalSick`; a genuinely thin animal must still be refused.
- **Positive regression:** Buy 6 `beef_cow_calf` heads, run one Night with full feed/water; assert `avgWeightKg >= 550`, `conditionScore >= 3`, `clinicalSick !== true`, and `livestockSaleGate` does not return `CLINICAL_SICK` (standstill may still block an immediate sale).
- **Negative regression:** Set a beef herd to 250 kg with no mature weight override and run one Night; assert `conditionScore === 1`, `clinicalSick === true`, and a sale attempt is refused with `CLINICAL_SICK` before any cash/head mutation.

### F-02 — High — Disposal-clear history is lost when the 20-record care ring rolls

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` (20), `#recordCareTask` (`recentTasks` sliced), `#pairedDisposalClear`; `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (reads dispose ordinals only from `herd.care.recentTasks`), `#advanceDisposalCompounding`.
- **Caller chain:** death movement → Night `advanceDisposalCompounding` → `staleDisposalClock` → `pairedDisposalClear`; a lawful `husbandry_task action=dispose` writes a `dispose` task into the 20-entry ring; 20 later care tasks (feed/water/clean/…) evict that record; the next Night the death is paired with no disposal and appears outstanding again.
- **Persisted before / after state:** Before eviction: `movements[death:id]` plus `care.recentTasks` contains dispose at the matching day. After 20 further `recordCareTask` entries, the dispose task is gone while the death movement remains. A later Night can post `DISP-<herd>-<movement>@<night>` again; because the earlier disposal was timely it created no settling key, so the guard does not save it.
- **Ledger / NAV effect:** A false `DISPOSAL_COMPOUND` fine (up to `DISPOSAL_COMPOUND_CAP_CENTS = 30,000`c, growing geometrically) can be posted, a neighbour complaint recorded, and an enteric outbreak seeded for an already-disposed carcass. This violates once-only settlement and year-boundary durability.
- **Exact fix:** Persist disposal clearance on the actual death movement (e.g. `disposedYearIndex`/`disposedDay` or `disposed: true` set by the `dispose` handler), or add a bounded `herd.disposalClearedMovementIds` set keyed by movement id that is not the 20-item care ring. Change `staleDisposalClock` to pair by death movement id using this durable stamp; keep `care.recentTasks` only for care-score history.
- **Positive regression:** Create a death movement, dispose it, record at least 20 non-dispose care tasks, advance one Night; assert `staleDisposalClock` is null, no disposal ledger entry is posted, and no complaint/outbreak is added.
- **Negative regression:** Create a death movement, do not dispose it, advance two Nights past the deadline; assert exactly one disposal charge per death/night, then advance a replay of the same Night and assert no second charge.

### F-03 — High — Night fire/spill consumption ignores the returned 25% residual

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/engine/grazing.ts#consumeHerdIncidentTick` (returns `residualFireDamage`/`residualSpillContamination` at 75%); `src/farmbench/engine/species-husbandry.ts#advanceHerdIncidentsNight` (re-applies the original `incident.severityPoints` and persists the original severity clamped); `src/farmbench/engine/grazing.ts#incidentGradeWriteDownShare` (reads original severity for grade write-downs).
- **Caller chain:** catalog `fire`/spill event → `seedHerdIncidentsFromEvents` → `advanceHerdIncidentsNight` → `consumeHerdIncidentTick` (returns debits and residual) → caller persists the public `severityPoints` field instead of the residual channels.
- **Persisted before / after state:** A 40-point incident on Night 1 applies 40×0.2 = 8 health debit, 40×0.01 = 0.4 condition debit, 40×0.5 = 20 kg feed loss (helper rates), then persists 40 points. Night 2 again applies the full 40-point debit instead of the helper's 30-point residual; the incident never decays toward 0. This repeats until the operator pays cleanup.
- **Ledger / NAV effect:** Every repeated condition/health/feed hit lowers future cull/NAV value; there is no per-Night ledger fine for the incident itself, so the loss is indirect but repeated and unbounded until cleanup.
- **Exact fix:** In `advanceHerdIncidentsNight`, convert `tick.residualFireDamage`/`tick.residualSpillContamination` back into persisted `incident.severityPoints` (or persist separate `fireRemaining`/`spillRemaining` fields), and update `incidentGradeWriteDownShare` to read the same live residual authority; keep the hard cap at `HERD_INCIDENT_MAX_SEVERITY`.
- **Positive regression:** Seed a 40-point fire incident and advance one Night; assert the persisted incident becomes 30 points (25% decay), the next Night applies the smaller debit, and the grade write-down share declines monotonically.
- **Negative regression:** With no `clean_incident` call, verify severity never exceeds the published cap and a fully decayed incident clears to zero; a caller-supplied `severityPoints`/grade label must not reset it upward.

### F-04 — Medium — Reserve alerts use generic beef-inappropriate defaults and omit low-water/freeze signals

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` (defaults `DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD = 5`, `DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD = 30`, `DEFAULT_ALERT_T_MIN_C = 10`; only a feed-cover alert and a frozen-water alert); `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (calls `reserveAlerts(state)` with no options); `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/foundation.ts#herdStatusBase`.
- **Caller chain:** `buildObservation`/alert fan-in → `domainObservationAlerts` → `reserveAlerts` without the herd's catalog feed/water need or current weather; the frozen-water branch receives `tMinC = 10` by default.
- **Persisted before / after state:** For a 6-head beef herd with 120 kg feed, actual need is 72 kg/day (12 kg/head) and cover is 1.67 days; the alert uses 30 kg/day (5 kg/head), reports 4.0 days, and raises no alert under the 3-day threshold. A 100 L water reserve for 6 heads (actual 50 L/head = 300 L/day) has 0.33 day cover and raises no water-cover alert at all. At `tMinC <= -5` the report's frozen fraction is 0 because the caller never supplied weather, so the `reserve:water-frozen` branch is unreachable from the alert fan-in. The same 5 kg / 30 L defaults also appear in `observe-alerts.ts` for `feedShare`/`waterShare`/`hungerTier`/`thirstTier`.
- **Ledger / NAV effect:** No direct ledger effect from the alert, but the delayed warning misses the paid feed/water recovery window; the subsequent Night's starvation/death write-down and sale refusal are economic losses caused by the observation gap.
- **Exact fix:** Make `reserveAlerts` accept a per-herd daily feed/water need resolver (or `animalById` from the catalog), a real `tMinC` from `weatherForRunDay`/`state.climate`, and the heated-trough flag. Add a `report.waterDaysRemaining < alertDays` alert with `enablingTool: 'manage_water'`. Pass the options from `domainObservationAlerts`; make the freeze branch read actual weather or persisted `herd.waterQuality.frozenFraction`, not a hard-coded thermoneutral default.
- **Positive regression:** 6 beef heads with 60 kg feed, 100 L water at `tMinC=-5`, unheated produce a feed alert, a low-water alert, and a frozen-water alert with `enablingTool` and herd id; 6 heads with 500 kg feed and 1,000 L water at `tMinC=15` produce none.
- **Negative regression:** A state with no beef herd emits no beef reserve alert; the alert must not read a caller-provided `feedDaysRemaining` or `frozenFraction` label.

### F-05 — Medium — `get_herd_health_status` reports farm-wide programme coverage for one herd

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/tools/registry/herd-health.ts#get_herd_health_status` (`coveragePct: healthProgrammeCoverage(state)`); `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` (loops all herds); `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` (the correct per-herd equivalent, already used by the live `advanceHerdDisease` risk factor).
- **Caller chain:** agent asks for one herd's health status → registry handler finds `herd`, returns that herd's tasks and due rows, then computes `coveragePct` across every live herd.
- **Persisted before / after state:** With `H-001` (layer) at 100% and the beef herd at 0% scheduled programme, the beef response shows `coveragePct` from the combined farm. The selected herd's tasks/due rows are correct, but the coverage number used to judge prevention is not.
- **Ledger / NAV effect:** No immediate cash/NAV mutation, but prevention decisions and expected disease risk are misread; an operator may skip a beef programme based on a layer herd's coverage.
- **Exact fix:** Export a `healthProgrammeCoverageForHerd(herd, clock)` helper (or reuse `programmeCoveragePct`), and return that in `get_herd_health_status`. Preserve `healthProgrammeCoverage` for farm rollups; align the no-task sentinel (0 tasks => 100) across both readouts.
- **Positive regression:** Two herds with independent programmes: herd A complete and in date, herd B overdue; assert `get_herd_health_status` returns lower coverage for B than for A, independent of A's state.
- **Negative regression:** Schedule a task on the layer herd only; assert the beef herd's `coveragePct` does not change and `advanceHerdDisease` uses the per-herd coverage.

### F-06 — Medium — Daily pasture intake and density do not use the herd's persisted paddock

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (calls `pastureIntake({fields,...})` and `stockingDensityAuHa` over `grazeablePastureAcres(fields)`); `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`; `src/farmbench/engine/housing-grazing.ts#grazeablePastureAcres`; `src/farmbench/engine/grazing.ts#checkRotation`, `#restPaddockGrowth`, `#PARASITE_DECAY_PER_REST_DAY`; `src/farmbench/tools/registry/housing.ts#invokeRotatePasture`.
- **Caller chain:** `rotate_pasture`/`graze_paddock` persist `herd.paddockId`; the daily Night tick ignores that id for pasture intake and density, while `parasiteLoadForHerd` does read `herd.paddockId`.
- **Persisted before / after state:** A herd assigned to a bare paddock still gets `pastureFeedKgPerHead` from every farm `field` with `forageKgHa`, and rotating onto a rested paddock does not change daily field-based intake/density. `restPaddockGrowth` updates the assigned paddock's `restDays`/`parasiteLoad`, but the feed leg uses a different store.
- **Ledger / NAV effect:** No direct ledger post; the daily feed reserve is not drawn down when other fields provide forage, understating feed cost, overstating growth, and miscalculating cull/NAV value.
- **Exact fix:** When a herd has a `paddockId`, resolve that paddock and derive daily forage intake and AU/ha from it (or from the assigned fields with an explicit failure when the paddock is absent), or unify `PaddockState` and field pasture so one store drives both `graze_paddock` and the daily ration.
- **Positive regression:** Two fields/paddocks: herd `paddockId` points at the bare one, the other is full; run one Night and assert `pastureFeedKgPerHead` is zero (or bounded by the assigned paddock), not sourced from the other field.
- **Negative regression:** Rotate a herd from a grazed paddock to a rested one; assert `restDays=0` on the new paddock, the old paddock receives rest regrowth, and daily density is calculated from the destination acres.

### F-07 — Medium — A beef herd with no bedding record never incurs the bedding penalty

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/engine/care.ts#daysSinceBedding` (returns null when never recorded), `#beddingStalenessPenaltyPerDay` (returns 0 when days is null), `#careStatus` (only adds a `bedding` reason when `lastBeddingDays` is non-null); `src/farmbench/engine/livestock-husbandry.ts#winterBeddingShortfall` (requires non-null age), `#herdDiscipline`; `src/farmbench/engine/livestock-tick.ts#beddingStalenessPenaltyPerDay` caller.
- **Caller chain:** `createLivestockSystem` computes a farm-wide `beddingShort` from `straw-bedding` inventory, then `advanceHerdForTick` calls `herdDiscipline`; with no `care.lastBedding*` record, `beddingAgeDays` is null and `winterBeddingShortfall` is inactive. `beddingShort` is forwarded to the health path but only the poultry branch consumes it.
- **Persisted before / after state:** A beef herd that has never had `husbandry_task action=bedding` has `lastBeddingYearIndex/Day` absent, `beddingShort=true` when straw is short, and unchanged health/condition after cold/wet nights. After one actual bedding task, the same herd becomes penalized after seven days. Behavior therefore depends on whether an omission was recorded rather than on the animal's real bedding state.
- **Ledger / NAV effect:** No care cost is paid, no health/condition debit accrues, and the herd's NAV is overstated relative to a herd that bedded once and then stopped.
- **Exact fix:** For bedding-sensitive species (`beef_cow_calf`, `dairy_cow`, `sheep`, layers), treat an absent bedding stamp as stale for the health/condition path. Use the persisted `beddingShort`/pen bedding condition or a neutral initial stamp at purchase; apply `beddingStalenessPenaltyPerDay` or `WINTER_BEDDING_SHORTFALL_*` with the published 7-day threshold, avoiding double counting with poultry.
- **Positive regression:** Buy a beef herd, provide full feed/water, omit every bedding task for eight Nights, and assert a bedding care reason and the published health/condition debit after the threshold.
- **Negative regression:** Record a bedding task on day 1 and again on day 7; assert no penalty through the dry window; a never-bedded control state must not be treated as clean when the inventory/pen says bedding is short.

### F-08 — Low — Per-animal withdrawal expiry is one day late

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` (stores `withdrawalUntilDay`/`withdrawalUntilYearIndex` calculated as `state.clock.day + ceil(withdrawalTicks/4)`); `src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed` (`year * 1460 + day * 4`); `src/farmbench/engine/clock.ts#initialClock` (tick 0 is year 0, day 1, morning; day 1 start is `(day-1)*4`).
- **Caller chain:** `manage_livestock action=treat` → `recordTreatment`/`treatLivestock` sets the day-level until stamp → `saleGateForHerd` calls `checkAnimalSaleAllowed(animal, currentTick)` after the group treatment record has expired.
- **Persisted before / after state:** Treating on day 1 for 48 ticks (12 days) records `withdrawalUntilDay=13`. The correct end tick is 48 (day 13 morning); `untilTick = 13*4 = 52` keeps the animal blocked for four extra ticks (to day 14 morning). The group treatment record masks this until it expires, then the animal-level check adds the extra day.
- **Ledger / NAV effect:** No double charge; the delayed sale can shift the sale to another day, changing market timing, welfare score, and daily feed cost.
- **Exact fix:** Persist an absolute `withdrawalUntilTick = clock.ticks + withdrawalTicks` on the animal and compare `currentTick < withdrawalUntilTick`; update the group and per-animal gates to use the same tick authority (keep day fields only for readouts).
- **Positive regression:** Treat a scoped animal on day 1 with `withdrawalTicks=48`; advance to tick 47 and assert the gate blocks; advance to tick 48 and assert it allows.
- **Negative regression:** A treatment with 0 withdrawal ticks must allow immediately; a completed group treatment must not create an extra animal-level day of refusal.

### F-09 — Low — `newbornCare` bedding age is computed from `clock.day`, not an absolute day

- **Evidence class:** `source-verified`.
- **Files / symbols:** `src/farmbench/engine/observe-alerts.ts` (`newbornCare` block: `beddingAgeDays: Math.max(0, clock.day - herd.care.lastBeddingDay)` and `beddingDry: clock.day - herd.care.lastBeddingDay <= 2`); `src/farmbench/engine/observe.ts#HerdObservation` (`newbornCare` type).
- **Caller chain:** `buildObservation` → herd detail/alert fan-in → `newbornCare` readout derived from `herd.care.lastBeddingDay` and `clock.day`.
- **Persisted before / after state:** A beef herd bedded on day 350 (December) inspected on day 5 (January) yields `clock.day - lastBeddingDay = -345`, clamped to `beddingAgeDays = 0` and `beddingDry = true`. The persisted `care.lastBeddingDay` is intact; only the readout is wrong (and it reports fresh bedding at the moment of a year boundary when it is actually stale).
- **Ledger / NAV effect:** No direct ledger effect; the advisory readout is misleading for a newborn check decision and can suppress a paid bedding action.
- **Exact fix:** Compute the age from the absolute ordinal (`clock.yearIndex * 365 + clock.day`) against the stamped absolute ordinal, or reuse the existing absolute `beddingDryFor` helper; keep `beddingDry` consistent with `daysSinceBedding > 7`.
- **Positive regression:** With a bedding stamp on day 350, inspect on day 5 of the next year and assert `beddingAgeDays` reflects the true elapsed days (>7) and `beddingDry === false`.
- **Negative regression:** With a stamp two days ago within the same year, assert `beddingAgeDays === 2` and `beddingDry === true`; no negative age is ever reported.

## Resolved since prior audit

### Against the immediately prior 2026-12-28 audit

The prior audit reported F-01..F-08. Re-checking the current tree (source files last touched 2026-12-24, unchanged since that audit), **all eight remain open** with the same current evidence:

| Prior id | Status | Current evidence |
|---|---|---|
| Prior F-01 | **Still open** | `buyLivestock` still leaves `avgWeightKg`/`daysSinceBirth` unset for `beef_cow_calf`; `CALIBRATED_START_WEIGHT_KG.beef_cow_calf = 250`; `herdSufficiency` still compares against `CAP_WEIGHT_KG = 550`; `deriveClinicalSick` `conditionFloor: 2` → `clinicalSick: true`. |
| Prior F-02 | **Still open** | `staleDisposalClock` still reads dispose ordinals only from `herd.care.recentTasks`, capped at `MAX_CARE_TASK_RECORDS = 20`. |
| Prior F-03 | **Still open** | `advanceHerdIncidentsNight` still persists `incident.severityPoints` unchanged, ignoring `residualFireDamage`/`residualSpillContamination`. |
| Prior F-04 | **Still open** | `reserveAlerts` defaults still `5` kg / `30` L / `tMinC=10`; `domainObservationAlerts` still calls `reserveAlerts(state)` with no options; no low-water day-cover alert. |
| Prior F-05 | **Still open** | `get_herd_health_status` still returns `coveragePct: healthProgrammeCoverage(state)` (farm-wide). |
| Prior F-06 | **Still open** | `pastureIntake` and `grazeablePastureAcres` still read `state.fields`, not `herd.paddockId`. |
| Prior F-07 | **Still open** | `daysSinceBedding` still returns null for a never-bedded herd and `beddingStalenessPenaltyPerDay` returns 0. |
| Prior F-08 | **Still open** | `treatLivestock` still stores `day + ceil(ticks/4)` and `checkAnimalSaleAllowed` still computes `year*1460 + day*4` (four ticks late). |

F-09 is newly added and was not reported by the prior audit (the prior audit noted the defect only as an observation note in gate-06).

### Against the earlier placeholder audit

The earlier placeholder report in this folder listed two anchor/citation issues rather than behavioral findings. Current-tree disposition:

| Prior id | Prior claim | Current evidence / status |
|---|---|---|
| Prior F-01 | `src/farmbench/engine/scenario.ts#LIVESTOCK` is referenced but not exported | **Resolved / not a defect.** `LIVESTOCK` remains internal; `buildStartingState` is the exported opening-state authority. Only the layer herd `H-001` is seeded; beef is bought through `buy_livestock`. |
| Prior F-02 | `allocateSequentialShares` has no live caller | **Resolved / superseded.** The live allocation authority is `allocateProportionalShares` (`livestock-reserves.ts:540`), called by `rollupCohortsHungerThirst`/observation. `allocateSequentialShares` no longer exists. |

## Verification / regression status

These are source-derived regression definitions, not executed tests. The project test suite and fixed-seed dispatcher were intentionally not run in this audit pass. Any fix should add the positive and negative assertions above to the existing beef cow-calf acceptance suite.

## Source anchors checked for current behavior

`src/farmbench/catalog/data/animals/animals.json` (beef row: `id=beef_cow_calf`, `products=["beef-calf","cull-cow","manure"]`, feed 12 kg / water 50 L, purchase 150,000c); `src/farmbench/engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` (`beef_cow_calf` → `cull-cow`); `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` (`beef_cow_calf: 40`); `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` (`cow.gestationDays: 283`); `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`; `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` (`beef_cow_calf` wean 250 / market 550); `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/scoring.ts#computeNav`.

## Implementation status (2026-12-30)

Every finding below is **Implemented and verified** by the beef cow-calf regression suite in `tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts` (19 tests, 0 failures). No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`buyLivestock`): bought beef cow-calf herds now carry `purchaseWeightKg = SPECIES_GROWTH_CURVES.beef_cow_calf.marketWeightKg` (550 kg) and a fallback mature `ageDays = BREEDING_WINDOWS.cow.minAgeDays` (the catalog `purchase_age_days: 300` still wins) | `F-01 ... positive` (bought herd reaches BCS ≥ 3, `clinicalSick !== true`, sale gate not `CLINICAL_SICK`), `F-01 ... negative` (250 kg thin cow still scores BCS < 2, `clinicalSick: true`, gate `CLINICAL_SICK`); updated stale `tests/unit/w1-buy-livestock.test.ts` to assert mature beef purchase and to keep the caller-`adult`-ignored contract on `dairy_cow` |
| F-02 | High | Implemented and verified | `src/farmbench/engine/state/herd-care-state.ts` (`HerdMovementRecordState.disposedYearIndex` / `disposedDay`); `src/farmbench/engine/care.ts` (`markOldestDeathDisposed` called by `recordCareTask` on `dispose`, `outstandingDisposalDeaths`); `src/farmbench/engine/livestock-husbandry.ts` (`staleDisposalClock`); `src/farmbench/engine/predation.ts` (`uncollectedCarcassCount`, `deadStockDisposalGate`); `src/farmbench/engine/waste-system.ts` (dead-stock duty); `src/farmbench/engine/observe-views.ts` (disposal readout); `src/farmbench/tools/registry/animal-care.ts` (dispose late-fine clock) | `F-02 ... positive` (disposed death stays clear after 20 later care tasks, no compounding charge), `F-02 ... negative` (undisposed death compounds once, Night replay does not double-post) |
| F-03 | High | Implemented and verified | `src/farmbench/engine/species-husbandry.ts` (`advanceHerdIncidentsNight`): persists the 25% residual returned by `consumeHerdIncidentTick`, clamps to `HERD_INCIDENT_MAX_SEVERITY`, and clears below 0.05 | `F-03 ... positive` (40 → 30 → 22.5, grade write-down falls monotonically), `F-03 ... negative` (decay clears to zero, `registerHerdIncident` clamps at 100 and cannot overwrite a live incident) |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/livestock-constants.ts` (`DAILY_WATER_L_PER_HEAD` catalog mirror); `src/farmbench/engine/livestock-reserves.ts` (`ReserveAlertOptions.dailyWaterLPerHerd`, used in `reserveAlerts`); `src/farmbench/engine/observe-alerts.ts` (`domainObservationAlerts` passes the species water baseline; `herdDecisionProjection` water share uses it); `src/farmbench/engine/care.ts` (`creditCareReserves` species-aware fallback). Feed/water alerts, `tMinCPerHerd`, `dailyFeedKgPerHerd` and `heatedWaterPerHerd` were already wired in the tree and were verified | `F-04 ... positive` ×2 (feed + low-water + frozen-water alerts with tools/ids at −5 °C; observation fan-in reads 50 L/head, not 30), `F-04 ... negative` (well-stocked herd at 15 °C raises none) |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/herd-health-programme.ts` (new `healthProgrammeCoverageForHerd`); `src/farmbench/tools/registry/herd-health.ts` (`get_herd_health_status` returns per-herd `coveragePct`) | `F-05 ... positive` / `negative` (completed layer programme leaves the beef herd at 0% coverage; layer changes do not move the beef number) |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/livestock-tick-helpers.ts` (new `paddockPastureIntake`); `src/farmbench/engine/livestock-tick.ts` (`LivestockHerdTickContext.paddocks`, `advanceHerdForTick` uses the assigned paddock for both intake and stocking density when `paddockId` is set); `src/farmbench/engine/livestock.ts` (threads `paddocks` through the tick and writes the grazed paddock back) | `F-06 ... positive` (bare assigned paddock draws more reserve than the same herd grazing full fields), `F-06 ... negative` (`paddockPastureIntake` returns zero for bare paddock and debits a full one) |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/care.ts` (`daysSinceBedding` falls back to the earliest purchase/arrival ordinal when no bedding stamp exists, so `beddingStalenessPenaltyPerDay` and `careStatus` penalize never-bedded arrivals after 7 days); `src/farmbench/engine/livestock-husbandry.ts` (`beddingAgeDays` / `beddingDryFor` same fallback). `winterBeddingShortfall` and the never-bedded care reason were already present and verified | `F-07 ... positive` (9 days unbedded → `bedding` reason, positive health debit and `beddingStalenessPenaltyPerDay`), `F-07 ... negative` (fresh day-7 bedding stays clean through day 9) |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/state/realism-contracts.ts` (`AnimalState.withdrawalUntilTick`); `src/farmbench/engine/livestock-cohorts.ts` (`animalWithdrawalUntilTick`, `checkAnimalSaleAllowed`, `saleGateForHerd` remaining-ticks); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`treatLivestock` writes `clock.ticks + withdrawalTicks`); `src/farmbench/engine/livestock-nutrition.ts` (copper dose writes the same tick stamp) | `F-08 ... positive` (48-tick treatment blocks at tick 47, allows at tick 48), `F-08 ... negative` (no extra day after group withdrawal) |
| F-09 | Low | Implemented and verified (already in tree) | `src/farmbench/engine/observe-alerts.ts` `herdDecisionProjection.newbornCare` now computes `beddingAgeDays` / `beddingDry` through the absolute-ordinal `beddingAgeDays` / `beddingDryFor` helpers | `F-09 ... positive` (day-350 → year-2 day-5 reads 20 days, not dry), `F-09 ... negative` (two-day-old stamp reads 2, dry) |

### Intentional behavior changes

- F-01: a bought beef cow-calf herd starts at 550 kg / catalog age 300 instead of the 250 kg weaned-calf basis, so the opening BCS is no longer 1 and the first Night no longer marks a healthy purchase `clinicalSick`.
- F-02: a `dispose` care task durably stamps the oldest outstanding death movement; the 20-entry care ring remains care-score history only. Legacy saves with no movement stamp still pair through the care ring.
- F-03: incident severity now decays 25% per Night instead of persisting the original points, and a fully decayed incident is removed; a caller/event cannot raise a live incident or exceed the 100-point cap.
- F-04: reserve alerts and the observation water share/thirst tier read the species catalog water baseline (beef 50 L/head) instead of the generic 30 L default; herd-aware feed need and weather already existed.
- F-05: `get_herd_health_status` returns the selected herd's `coveragePct`; an unknown herd id reports 0 rather than the farm rollup.
- F-06: when `herd.paddockId` is set, daily pasture intake, its forage depletion and stocking density read that paddock (a missing paddock leaves no forage); herds without a paddock keep the field-wide behaviour.
- F-07: a herd bought and never bedded accumulates bedding age from arrival and is penalized after the published 7-day window; herds with no arrival movement (e.g. the ledger-less opening flock) keep their prior behaviour.
- F-08: per-animal withdrawal is persisted as an absolute tick; legacy day-only stamps are converted with `(day - 1) * 4`, correcting the one-day lateness.
