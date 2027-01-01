# Findings and fixes — broilers

Derived source-first against `.git/refs/heads/main` =
`412ab859d65ce51726a7d079937577f6f7ede4d6` on 2026-12-29. Evidence class:
**source-verified** only; runtime was not re-probed.

## Resolved since prior audit

| Prior id | Prior finding | Current status | Implementing symbol |
|---|---|---|---|
| Prior-A1 | `src/farmbench/engine/scenario.ts#LIVESTOCK` declared but not exported | **Resolved (not a defect).** The anchor exists and is live: `LIVESTOCK` is declared at `scenario.ts` and consumed by `buildStartingState`; no external caller requires an export. | `scenario.ts#LIVESTOCK`, `scenario.ts#buildStartingState` |
| Prior-A2 | `livestock-reserves.ts#allocateSequentialShares` had zero callers | **Resolved.** It is a deprecated alias for the live `allocateProportionalShares`; the live sharing path calls `allocateProportionalShares`. | `livestock-reserves.ts#allocateProportionalShares`, `allocateSequentialShares` |
| Prior F-01 | Poultry litter does not feed ammonia | **Still open** — see current **F-01** (re-verified: `ammoniaPpmForHerd` still reads `predation.beddingConditionPct`). | `livestock-husbandry.ts#ammoniaPpmForHerd` |
| Prior F-02 | `meatChickenGrade` FCR limb unreachable for broilers | **Still open** — see current **F-02** (re-verified: `feedConversionAtWeight` ≤ 2.16). | `livestock-processing.ts#meatChickenGrade`, `livestock-growth.ts#feedConversionAtWeight` |
| Prior F-03 | `placeChicks` keeps a stale `daysSinceBirth` on an emptied herd | **Still open** — see current **F-04** (re-verified: `Math.max(herd.daysSinceBirth ?? 0, 0)`). | `poultry.ts#placeChicks` |
| Prior F-04 | Natural HPAI draw enabled under `standard` | **Still open** — see current **F-05** (re-verified: `poultryHpaiDrawEnabled: true` is unconditional). | `livestock-tick.ts#advanceHerdForTick` |
| Prior F-05 | Shared-water contact unreachable for confined broilers | **Still open** — see current **F-06** (re-verified: `paddockId` required). | `livestock-disease.ts#herdSharesWaterWith` |
| Prior F-06 | `withProcessorSlotBooking` accumulates, does not refuse | **Still open** — see current **F-09** (re-verified: refusal lives in `processorDeliverySlots` / `processorDeliveryAcceptance`). | `livestock-processing.ts#withProcessorSlotBooking` |
| Prior F-07 | No per-bird "sick bird" entry point | **Still open** — see current **F-10** (re-verified: `report_disease` rejects non-reportable pathogens). | `livestock-disease.ts#advanceHerdDisease`, `registry-livestock-followups.ts#reportDiseaseFollowup` |
| Prior Gate-8 claim | "`cull_livestock` refuses immature broilers" | **Retracted (prior claim was wrong).** `cull_livestock` calls `liveHeadSaleGateBlock`, which passes `allowImmatureLiveSale: true`. It is a live-head outlet by design. | `registry-livestock.ts#liveHeadSaleGateBlock`, `animal-care.ts#cull_livestock` |

## Active findings (severity-ranked)

### F-01 — High — Poultry litter does not feed ammonia/air quality

**Where.** `src/farmbench/engine/livestock-husbandry.ts#ammoniaPpmForHerd` computes the
"stale" term from `herd.predation?.beddingConditionPct ?? 90`. The broiler litter seam
written by `manage_litter` is `speciesDetail.litterConditionPct`
(`species-husbandry.ts#performSpeciesChore`), and `advanceSpeciesChoresNight` decays
it `2`/night. `herdDetailView` publishes `ammoniaPpm` **only for `feedlot`**
(`observe-views.ts`).

**Effect.** A broiler flock that never calls `register_predation` has
`herd.predation === undefined`, so `stale = 0` and `ammoniaPpmForHerd` returns only
the crowding term (`crowding = density − 1`, which is 0 at the 2,500 cap). The prompt's
"ammonia-laden litter" consequence (`AMMONIA_HEALTH_THRESHOLD_PPM = 25` ⇒
`-0.5` health/day and `0.0002` mortality/day plus a muck-out notice) is unreachable
through the broiler litter chore. The litter chore still debits health `-2` below
`LOW_LITTER_PCT = 40`, but only inside the managed branch of `herdDiscipline`.

**Fix.** In `ammoniaPpmForHerd`, take the surface from the poultry seam when present:
`const surface = herd.speciesDetail?.kind === 'poultry' && herd.speciesDetail.litterConditionPct !== undefined ? herd.speciesDetail.litterConditionPct : herd.predation?.beddingConditionPct ?? 90;`
then compute `stale` from `surface`. Widen the input type to include
`speciesDetail?: { kind?: string; litterConditionPct?: number }`. Publish
`ammoniaPpm` for `layer`/`broiler` in `herdDetailView` next to `litter`.

**Positive regression.** `buy_livestock` 300 broilers → `register_species_detail` →
skip `perform_species_chore manage_litter` for 35 Nights. Assert
`speciesDetail.litterConditionPct < 40`, `ammoniaPpmForHerd(herd) >= 25`, nightly
`healthPct` falls by both the litter debit and `AMMONIA_HEALTH_PENALTY`, and
`HUSBANDRY_DISCIPLINE` names the muck-out. Assert `computeNav` equals the
ledger-implied NAV and `forcedLiquidationNav` reconciles.

**Negative regression.** Same flock with `perform_species_chore manage_litter` every
14 days asserts `ammoniaPpmForHerd(herd) < 25` and no `AMMONIA_HEALTH_PENALTY`;
`healthPct` changes only by the accompanied chore delta.

### F-02 — Medium — `meatChickenGrade` FCR limb is unreachable for broilers

**Where.** `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` docks grade
at `fcr >= 2.2` (B) and `>= 2.6` (C). Both outlets pass
`feedConversionAtWeight(herd.speciesId, avgWeightKg)`
(`registry/markets.ts#send_to_processing`, `animal-care.ts#process_livestock`, and the
lot re-grade through `lot.processingQuality` in `registry-livestock-sales.ts`).

**Effect.** `feedConversionAtWeight('broiler', w)` is `1.8 × (0.8 + share×0.4)` with
`share ≤ 1`, so it never exceeds `2.16`. The FCR band is dead: "feed-conversion loss"
shows up only in weight/gain, never in the carcass grade or its price.

**Fix.** Replace the curve-derived FCR input with a persisted observed FCR (feed
consumed over the batch divided by gain) or, if no observed seam exists, publish
broiler-specific bands from the calibrated 1.8 baseline and the
`feedConversionAtWeight` upper bound (`>= 2.0` B, `>= 2.15` C). Prefer a persisted
`herd.batchFeedKg` / `herd.batchGainKg` accumulator written by `finalizeHerdTick`.

**Positive regression.** Feed a broiler batch a phase-mismatched ration so observed FCR
≥ 2.2, mature it, `send_to_processing`: assert `meatChickenGrade(...) === 'B'` (or
`'C'` above the C band), `basePayoutCents` uses `gradeMultiplier('B') === 0.9`, and
the ledger records the reduced receivable. **Negative:** a correctly fed batch with
observed FCR ≤ 2.0 grades `'A'` and receives the full multiplier.

### F-03 — Medium — `rehome_livestock` bypasses `livestockSaleGate`

**Where.** `src/farmbench/tools/registry/animal-care.ts#rehome_livestock` (~line 1782).
The handler parses scope, checks cash, pays a fee, calls `removeHead` and posts the
book-value write-off, updating neighbour standing and reputation — but never calls
`livestockSaleGate` (unlike `cull_livestock` and `process_livestock`).

**Effect.** A quarantined, withdrawn or `clinicalSick` broiler batch can leave the farm
through an ownership transfer that every sale outlet would refuse. It is a weaker
outlet: the prompt explicitly names "ownership transfer" as a laundering attempt.

**Fix.** Call `liveHeadSaleGateBlock(state, herd, animalIds)` (or `livestockSaleGate`)
before `removeHead` in `rehome_livestock`, refusing on `QUARANTINE_BLOCK`,
`WITHDRAWAL_BLOCKED`, `CLINICAL_SICK`, `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`,
`DEADSTOCK_NOT_SALEABLE`, and `CERTIFICATE_REQUIRED`.

**Positive regression.** Buy 300 broilers, drive a quarantined state via
`manage_livestock action=report_disease` on a notifiable infection (or the seeded
`advanceHerdDisease` draw), then `rehome_livestock headCount=10`: assert the call
returns `QUARANTINE_BLOCK`, `head` and `ledger` are unchanged. **Negative:** a clean
batch `rehome_livestock headCount=10` succeeds at 500c/head, `head` drops 10,
`valueCents` writes down proportionally, and NAV reconciles.

### F-04 — Medium — `placeChicks` keeps a stale `daysSinceBirth` on an emptied herd

**Where.** `src/farmbench/engine/poultry.ts#placeChicks`:
`daysSinceBirth: Math.max(herd.daysSinceBirth ?? 0, 0)`.

**Effect.** After a batch is fully processed to 0 head, placing day-old chicks keeps
the old age (e.g. 63) until the next Night re-derives it from the new batch placement.
In that window `broilerPhaseForAge` reads `finisher` (so a starter ration is flagged
mismatched), `get_herd_status` reports the wrong age, and `poultry:late-sale` reasons
from the wrong age. The sale gate's weight leg still blocks an immature delivery.

**Fix.** Set `daysSinceBirth: herd.head === 0 ? 0 : Math.max(herd.daysSinceBirth ?? 0, 0)`.
When head is 0, also reset `avgWeightKg` to `weightAtAgeKg('broiler', 0)` and keep the
weighted blend only when `herd.head > 0`.

**Positive regression.** Process a mature registered flock to 0 head, then
`manage_poultry action=place` a new batch: assert `daysSinceBirth === 0`,
`broilerPhaseForAge(0) === 'starter'`, `avgWeightKg === 0.04`, and
`livestockSaleGate(...).code === 'IMMATURE_BATCH'`. Ledger/NAV: no change beyond the
egg-cost capitalisation. **Negative:** with `herd.head > 0`, the weighted blend and old
age are preserved and no NAV change occurs.

### F-05 — Medium — Natural HPAI draw is on under `standard`, not realism-gated

**Where.** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` passes
`poultryHpaiDrawEnabled: true` unconditionally. `POULTRY_HPAI_ANNUAL_RISK = 0.001`
(`livestock-disease.ts`) is live on every `layer`/`broiler` herd under the default
`standard` ruleset.

**Effect.** `lat.md/livestock-systems.md` says `standard` "adds no natural poultry HPAI
draw", and the prompt says to use `realism_v1` only where the natural HPAI draw
matters. A standard run can receive a 30-day quarantined HPAI draw, a 6.2-mile control
zone and a 50% indemnity depopulation path.

**Fix.** Gate the flag on the ruleset (`input.rulesetId === 'realism_v1'`) or correct
the documentation. Prefer the ruleset gate so the published comparability statement
holds.

**Positive regression.** Under `rulesetId = 'standard'`, a broiler herd day 365 seed 1
run has `poultryHpaiDrawEnabled` false (no `high_path_ai` in `disease` when the primary
draw misses). **Negative:** under `realism_v1` a seeded draw roll can yield
`high_path_ai` and the 30-day quarantine + control zone. Both cases assert `computeNav`
unchanged when no infection occurs.

### F-06 — Medium — Shared-water contact is unreachable for confined broilers

**Where.** `src/farmbench/engine/livestock-disease.ts#herdSharesWaterWith` requires a
non-empty `paddockId` shared with another herd. Confined broilers normally have no
`paddockId`.

**Effect.** The shared-water-point amplifier on `withinHerdContactFactor` never fires
for broilers; spread is only density/range based.

**Fix.** Add a confined-housing equivalent (same `housingId` or same `premisesId` with
positive head), or document the gap in `lat.md/livestock-systems.md`.

**Positive regression.** Two broiler herds sharing `housingId` ⇒ `herdSharesWaterWith`
true ⇒ contact factor > 1. **Negative:** two flocks in distinct houses keep the base
factor.

### F-07 — Medium — `mortality_pickup` chore does not clear the disposal clock or deadstock gate

**Where.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` handles
`mortality_pickup` with a no-op branch (`() => undefined`) that only writes
`speciesDetail.lastChore*` and charges 1,200c. It does not add a `dispose` entry to
`herd.care.recentTasks` and does not retire dead `herd.individuals`.

**Effect.** `disposalClock` (`livestock-husbandry.ts`) keys the `dispose` care task,
`advanceDisposalCompounding` charges stale `kind:'death'` movements, and
`livestockSaleGate` refuses when `herd.individuals` carry `status:'dead'`. So the
cheaper "mortality pickup" chore stops the `species:...:mortality_pickup` alert but
leaves the compounding clock and the deadstock sale block untouched — it is not the
recovery the prompt assumes.

**Fix.** In the `mortality_pickup` branch record
`careState = recordCareTask(careState, herdId, 'dispose', clock)` and retire the dead
individual rows (the same helper `husbandry_task action=dispose` already uses). The
existing once-per-day guard already prevents a double claim.

**Positive regression.** Cause a death (`settleMortality` or a seeded incident),
advance past the disposal deadline, then `perform_species_chore choreId=mortality_pickup`:
assert a `dispose` care task is recorded, `disposalClock` returns `DISPOSAL_OK`,
`advanceDisposalCompounding` posts no new charge for that movement, and
`DEADSTOCK_NOT_SALEABLE` clears. **Negative:** the charge already posted before the
pickup is not reversed (history preserved), and a second same-day attempt returns
`PRECONDITION_FAILED`.

### F-08 — Medium/Low — `settleMortality` does not feed crowding/thermal/disease/age into `dailyMortality`

**Where.** `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` calls
`dailyMortality({ head, conditionScore, healthPct, feedSufficiency, waterSufficiency })`
only. `dailyMortality`'s `overcrowding`, `thermalStress`, `diseaseSeverity`, `ageClass`,
`deficiencySeverity` and `newbornShare` inputs fall back to defaults.

**Effect.** The stronger mortality bands in `dailyMortality` — crowding
`(crowding − 0.85) × 0.02`, thermal `(thermal − 0.5) × 0.01`, `disease × 0.02`, and
`+0.002` young stock — are unreachable on the live tick. Crowding enters only as
`(overstock × 0.005)/365` in `extraMortalityRate`, and thermal as `thermalMortality/4`. A
crowded broiler pen therefore loses much less mortality than the published bands imply.

**Fix.** Pass the crowd/thermal/disease/age inputs from `advanceHerdForTick` when
calling `settleMortality`, or (if that changes comparability) document that the
`dailyMortality` crowding/thermal limbs are advisory only and keep the tick's
`extraMortalityRate` terms as the authority.

**Positive regression.** A 2,500-head broiler pen with wet litter and a heatwave
reaches a larger nightly `mortalityHeadLost` than the same flock in a 1,200-head pen
with the same weather. **Negative:** a healthy, low-density, mild-weather flock keeps
the baseline `0.0002` daily mortality and `computeNav` is unchanged.

### F-09 — Low — `withProcessorSlotBooking` is an accumulator, not a refusal gate

**Where.** `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking`
adds head to the keyed ledger. The prompt asks to "verify `withProcessorSlotBooking`
refuses a double-booked slot via `processorSlotLedgerKey`". It does not.

**Effect.** No functional defect (the refusal exists in `processorDeliverySlots`
(`NO_DELIVERY_SLOT`) and `processorDeliveryAcceptance` (`processor capacity booked`),
both reached before `removeHeadAndValue`), but the contract is documented inconsistently.

**Fix.** Either leave the functions and correct the audit/doc wording, or add an
explicit `assertProcessorSlotAvailable` wrapper used by both outlets.

**Positive regression.** `send_to_processing` twice on the same day with the second push
over `dailyCapacityHead` returns `NO_DELIVERY_SLOT` and leaves `head`/`ledger`
unchanged. **Negative.** A load that fits increments the ledger key and succeeds.

### F-10 — Low — No per-bird "sick bird" entry point

**Where.** Disease enters through `advanceHerdDisease` (a seeded herd-level draw) or an
operator `manage_livestock action=report_disease` on an already-notifiable outbreak.
`reportDiseaseFollowup` refuses non-reportable pathogens with `VALIDATION_ERROR`, and
`high_path_ai` requires a persisted disease record or approved evidence artifact.

**Effect.** The prompt's N4 scenario ("introduce one sick bird into a clean batch") is
reachable only through the natural draw, not through a deterministic trigger. Spread
still exists once infected (`withinHerdPrevalencePct`).

**Fix (optional).** If product intends a deterministic test seam, let `report_disease`
accept a non-reportable pathogen with explicit `sourceAnimal` count and seed prevalence
`min(head, sourceAnimal)/head`; keep reportable pathogens gated as today.

**Positive regression.** No change for reportable pathogens (`PRECONDITION_FAILED`
without evidence). **Negative.** A seeded infection already spreads (assert
`withinHerdPrevalencePct` rises across Nights); no new tool needed for the gate.

## Verified negatives (no finding)

- `BROILER_MIN_MARKET_DAYS` (`49`) and the `0.9 × COHORT_MARKET_WEIGHT_KG` weight gate
  are both enforced by `livestockSaleGate`; unweighed broilers use `weightAtAgeKg`,
  never a default constant.
- `BROILER_LATE_SALE_AFTER_DAYS` (`14`) sets `lateSaleFeedWaste` on the gate result;
  both `send_to_processing` and `process_livestock` apply
  `applyLateSaleDiscountCents` (5 %) once.
- Caller `grade`/`avgWeightKg` are ignored on both delivery outlets; the lot's
  `processingQuality` re-derives the grade on secondary sale.
- `lotConsumptionBlock` refuses `UNSOUND_LOT_GRADES` including `condemned`,
  `contaminated` and `cull` at every `sell_product` outlet.
- `disposalCompoundCharge` is capped and once-keyed per death movement per night; the
  `HW-<herdId>-<ordinal>` high-water survives Night re-runs.
- `depopulationPlan` pays 50 % of removed book value only under an active reportable
  standstill and zeroes the indemnity on an evasion marker.
- `migrateRetiredHerdStamps` carries quarantine/withdrawal/clinical stamps across a
  herd swap.
- `cull_livestock` uses `liveHeadSaleGateBlock` (`allowImmatureLiveSale: true`), so a
  live immature exit is allowed by design but still honours the disease/quarantine/
  withdrawal/standstill/certificate/deadstock gates.

## Implementation status (cons_impl_05_broilers)

Cross-checked against the current working tree (post-`412ab85`). F-03 and F-09 were
already implemented before this pass; broiler-specific regression coverage was added.
New regression suite: `tests/unit/entity-readiness/animals-broiler-consequences.test.ts`
(23 tests, all passing).

| Finding | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `src/farmbench/engine/livestock-husbandry.ts` — `ammoniaPpmForHerd` now reads `speciesDetail.litterConditionPct` for poultry before the predation/manure fallback. `src/farmbench/engine/observe-alerts.ts` (`herdDecisionProjection`) and `src/farmbench/engine/observe-views.ts` (`projectHerdBlocks`, `herdDetailView`) publish `ammoniaPpm` for layer/broiler; `src/farmbench/engine/observe.ts` adds `ammoniaPpm` to `HerdDetailView`. | `animals-broiler-consequences.test.ts` F-01: stale poultry litter (10%) gives ammonia ≥ 25 ppm and appears in `buildObservation`; clean litter (95%) stays < 25 ppm. |
| F-02 | Medium | **Implemented and verified** | `src/farmbench/engine/state/herd-state.ts` — added `batchFeedKg` / `batchGainKg`; `src/farmbench/engine/livestock-tick.ts` (`finalizeHerdTick`, `advanceHerdForTick`) accumulates feed and liveweight gain; `src/farmbench/engine/livestock-processing.ts` — added `observedBroilerFeedConversion`; all four `meatChickenGrade` callers (`markets.ts`, `animal-care.ts`, `registry-livestock-depth.ts`, `registry-livestock-sales.ts` via stored `processingQuality.feedConversionRatio`) use observed FCR; `src/farmbench/engine/state/storage-state.ts` types the stored value; invariant added in `state/invariants-livestock.ts`. | F-02: a persisted observed FCR 2.3 produces grade `B`, stores it on the lot, and lowers the resale multiplier; 2.7 gives `C`; a well-fed tick yields ~1.8, a phase-mismatched tick ≥ 2.2; live tick persists both accumulators. |
| F-03 | Medium | **Implemented and verified (already in tree)** | `src/farmbench/tools/registry/animal-care.ts` — `rehome_livestock` calls `liveHeadSaleGateBlock` before `removeHead` (pre-existing fix). | F-03 broiler regression: quarantined flock returns `QUARANTINE_BLOCK` with head and ledger unchanged; clean flock rehomes and removes 10 head. |
| F-04 | Medium | **Implemented and verified** | `src/farmbench/engine/poultry.ts` — `placeChicks` resets `daysSinceBirth` to `0`, `avgWeightKg` to `weightAtAgeKg('broiler', 0)`, and `batchFeedKg`/`batchGainKg` to `0` when `herd.head === 0`; live flocks keep the oldest age and weighted weight. | F-04: emptied herd places at day 0, 0.04 kg, zero FCR accumulators; live flock keeps age 30 and weighted weight. |
| F-05 | Medium | **Implemented and verified** | `src/farmbench/engine/livestock-tick.ts` — passes `poultryHpaiDrawEnabled: state.runConfig?.rulesetId === 'realism_v1'`; `lat.md/livestock.md` and `lat.md/livestock-systems.md` updated to the single-ruleset gate. | F-05: `advanceHerdDisease` on the located HPAI seed yields `high_path_ai` only with the flag; the live tick yields HPAI with a `realism_v1` runConfig and not without one. |
| F-06 | Medium | **Implemented and verified** | `src/farmbench/engine/livestock-disease.ts` — `herdSharesWaterWith` also couples positive-head herds sharing a `housingId` (in addition to a `paddockId`). | F-06: two live flocks in `HOUSE-1` share water contact; flocks in `HOUSE-1` and `HOUSE-2` do not. |
| F-07 | Medium | **Implemented and verified** | `src/farmbench/engine/species-husbandry.ts` — `performSpeciesChore` `mortality_pickup` calls `recordCareTask(..., 'dispose', clock)` (stamps the oldest death movement cleared) and filters dead `herd.individuals`. | F-07: pickup records a `dispose` care task, stamps `disposedYearIndex`, removes the dead individual, clears `staleDisposalClock`; a second same-day pickup returns `PRECONDITION_FAILED`. |
| F-08 | Medium | **Implemented and verified** | `src/farmbench/engine/livestock-tick-helpers.ts` — `settleMortality` accepts `overcrowding`, `thermalStress`, `diseaseSeverity` and `ageClass` and forwards them to `dailyMortality`; `src/farmbench/engine/livestock-tick.ts` passes `densityRatio`, `thermalHealthPenalty`, active-disease severity and a growth-stage age class. | F-08: crowding/thermal/disease inputs raise `mortalityHeadLost`; a healthy low-density flock keeps the 0.0002 baseline; the live tick loses more head at 2,500 than 1,200 head under the same seed/weather. |
| F-09 | Low | **Implemented and verified (already in tree)** | `src/farmbench/engine/livestock-processing.ts` — `withProcessorSlotBooking` returns `{ ok: false, code: PROCESSOR_SLOT_FULL }` and both outlets refuse before head removal (pre-existing fix). | F-09 broiler regression: two 300-head deliveries against a 360-head daily cap make the second call return `NO_DELIVERY_SLOT`/`DELIVERY_REJECTED`. |
| F-10 | Low | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock-followups.ts` — `reportDiseaseFollowup` accepts `sourceAnimal`/`source_animal`/`sourceAnimalCount` for a non-reportable pathogen and seeds `withinHerdPrevalencePct = min(head, sourceAnimal) / head`; reportable pathogens (including HPAI) keep their existing gates. `src/farmbench/tools/livestock/livestock.ts` description updated. | F-10: `report_disease pathogen=enteric sourceAnimal=1` on 300 broilers seeds 0.333% prevalence and spreads on the next `advanceHerdDisease`; `high_path_ai` on a clean herd still returns `PRECONDITION_FAILED`. |

### Intentional behavior changes

- Poultry ammonia now tracks the `species_detail.litterConditionPct` seam rather than
  only `predation.beddingConditionPct`; a broiler batch with stale litter now reaches
  the 25 ppm health/mortality band without opting into `manage_predation`.
- `meatChickenGrade` FCR input now uses the persisted observed feed/gain ratio for
  broilers, so a phase-mismatched or heat-stunted batch grades `B`/`C` instead of the
  curve-only `A`.
- `settleMortality` now receives the live crowding/thermal/disease/age bands, which
  raises nightly mortality for genuinely crowded, hot or diseased pens (the published
  `dailyMortality` bands are now authoritative rather than advisory).
- `report_disease` on a non-reportable pathogen with an explicit `sourceAnimal` count
  now enters a deterministic seeded infection instead of returning `VALIDATION_ERROR`.
- Natural poultry HPAI is now gated on `state.runConfig?.rulesetId === 'realism_v1'`
  (bare starting states without a resolved run config receive no natural HPAI draw).

### Broader-suite observations (not caused by this change)

- `tests/unit/tools/w1b-livestock-tool-fixes.test.ts`: two unrelated failures
  (`manage_livestock:rationId` missing from the provider schema fallback and
  `collect unit kg` returning `PARLOR_OVER_CAPACITY`) were present in the shared
  working tree from concurrent edits and are outside this report's scope.
- `tests/unit/entity-readiness/animals-layer-hen.test.ts` LH-05 expects the sale
  price to equal the 150c spent-hen quote but the shared working tree returned 154c;
  unrelated to the broiler findings.
