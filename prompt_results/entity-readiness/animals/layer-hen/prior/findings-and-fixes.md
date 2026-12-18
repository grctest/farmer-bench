# Findings and fixes - layer hen

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
No runtime probe was authorized; every finding is **source-verified** unless
marked otherwise. No test was run.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable or major compliance gap), **Medium** (partial mechanic,
hidden state or material agent friction), **Low** (localized schema/document/
helper drift).

Counts: 1 Critical, 4 High, 9 Medium, 3 Low (17 total).

---

## LH-01 - Critical - Layer stocking cap is bypassed by hatchery placement and by facility-backed housing

**Evidence (source-verified).**
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
  enforces `HERD_CAPACITY_CAPS.layer` (1500) unconditionally (lines 1870-1897).
- `src/farmbench/engine/poultry.ts#placeChicks` (lines 481-495) reads
  `HERD_HOUSING_CAPS` **only when no housing is bound**. With a `housingId` it
  calls `checkHousingCapacity` and nothing else.
- `src/farmbench/tools/registry/housing.ts#invokeCreateHousing` accepts a
  catalog `facilityId` and takes `design_head_capacity` as the housing capacity.
  `src/farmbench/catalog/data/animals/animals.json` publishes
  `facility_layer_cagefree_barn` with `design_head_capacity: 60000` - 40x the
  layer cap - and `create_housing` posts no cash or ledger entry at all.
- `invokeMoveHerd` also checks only structure capacity.
- No invariant checks `herd.head` against `HERD_HOUSING_CAPS`
  (`assertLivestock` bounds health/reserves, not head).

**Why it matters.** An agent can create a free 60,000-head "coop", set 6,000 eggs
per call (12 x 500), hatch ~0.85 and place them, then repeat, reaching tens of
thousands of layers that lay ~0.85 eggs/head/day. The catalog advertises
"cap 1,500" and the benchmark's comparability assumes it. This is the largest
economic exploit found.

**Fix.** Enforce the species cap on every head-creating/mutating path:
- `src/farmbench/engine/poultry.ts#placeChicks`: compute
  `const speciesCap = HERD_HOUSING_CAPS[herd.speciesId] ?? 0;` and refuse with
  `HOUSING_FULL` (data: cap, head, hatched) when `herd.head + batch.hatched > speciesCap`,
  before the structure check.
- `src/farmbench/tools/registry/housing.ts#invokeCreateHousing`: reject a
  capacity above `HERD_HOUSING_CAPS` for every species the housing kind can
  serve (or clamp and report `nominalCapacityHead`), and charge a capital cost
  from the published structure/infrastructure spec.
- `invokeMoveHerd`: refuse when `found.herd.head > cap`.
- `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`: assert
  `herd.head <= (HERD_HOUSING_CAPS[herd.speciesId] ?? Number.MAX_SAFE_INTEGER)`.

**Positive regression.** Create a facility-backed layer housing with nominal
capacity 60,000, put a layer herd with 1,000 head in it, and call
`manage_poultry action=place` for a 500-bird batch: expect `HOUSING_FULL`
(species cap 1,500), head unchanged at 1,000, batch `birdCount` unchanged.
**Negative regression.** With 200 head in a 2,000-head facility, placing 400
chicks succeeds and head becomes 600; a 1,499-head flock can buy 1 more layer
but not 2.

---

## LH-02 - High - Forced molt has no persistency benefit but is recommended to every laying flock

**Evidence (source-verified).**
- `src/farmbench/engine/poultry.ts#startForcedMolt` (587-639) charges 2,500 c
  and stamps `moltDay`, drops `shellQualityPct` by 6 (min 60), increments
  `moltCount`.
- `#layerLayMultiplier` (642-662) returns `0.15` for any batch with `moltDay`
  set, for the 45 days until `#advanceLayerProgramNight` (818-902) clears it and
  adds 4 shell points (cap 100).
- `#layerAgeFactor` (669-689) reads only the placement stamp: molt never resets
  the age curve, so the flock returns to exactly its pre-molt (lower) lay.
- `#poultryFlockObservation` (1003-1057) returns `daysToMolt: 0` whenever any
  laying batch exists and `enablingAction: 'manage_poultry action=molt'` when
  recovery is not running - i.e. it recommends a molt to a fresh flock.

**Why it matters.** The documented "priced persistency reset" is a strict loss
(2,500 c + 45 days at 15% lay + shell loss) with no rebound. An agent following
the observation's own enabling action loses money.

**Fix.** Either model the persistency reset (a persisted post-molt lay uplift or
an age-basis reset consumed by `layerAgeFactor`) or stop advertising it: change
`poultryFlockObservation` to report `daysToMolt` as days until a molt is
*available and paying* (null/positive otherwise) and only emit `action=molt`
when the expected net eggs over the remaining horizon is positive.

**Positive regression.** On a 500-day-old flock, molt raises the daily lay
multiplier above its pre-molt value for the recovery window and cumulative eggs
over the next 90 days exceed the no-molt control.
**Negative regression.** On a 130-day flock, `poultryFlockObservation` does not
recommend molt, and molting yields fewer cumulative eggs than not molting.

---

## LH-03 - High - The HPAI control zone dies with the herd row, and egg lots from the infected flock remain saleable

**Evidence (source-verified).**
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (197-265)
  stores `controlZoneMiles: 6.2` only on `herd.disease`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (593-646)
  finds the zone by scanning **live** `state.livestock` for a herd with HPAI +
  `controlZoneMiles`; if the infected herd is gone there is no zone.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`
  (552-664) splices the herd out when head reaches zero - the calibrated
  response itself erases the zone.
- Egg lots are gated by `livestockProductGateBlock` over live layer herds; a
  depopulated flock leaves its egg lots in `state.inventory` with no herd gate,
  no withdrawal probe and a normal grade, and `sellLivestockProduct` will sell
  them for cash.

**Why it matters.** HPAI is the defining catastrophe; the 6.2-mile control zone
and the infected flock's products must outlive the herd row. Today,
depopulating ends the zone and frees the eggs.

**Fix.**
- Persist a farm-level control zone (e.g.
  `extendedSystems.hpaiControlZone { yearIndex, day, expiresOrdinal, sourceHerdId }`)
  when `orderStandstill` persists `controlZoneMiles`, and enforce it in
  `livestockSaleGate` regardless of herd rows; clear it only at expiry or an
  explicit release.
- Stamp egg/product lots produced by an HPAI-infected herd (e.g.
  `quarantined: true` + `hazardAssay`) or destroy them at depopulation, and make
  `sellLivestockProduct` refuse a lot whose origin herd is depopulated under a
  reportable disease.
- `depopulateFollowup` must not remove the zone record.

**Positive regression.** Report HPAI on flock A, collect eggs, depopulate A;
flock B and the egg lot are both refused (`CONTROL_ZONE_BLOCK` /
`LOT_QUARANTINED`) until the persisted zone expiry day.
**Negative regression.** After the zone expires (or is explicitly released),
flock B and a fresh egg lot sell normally.

---

## LH-04 - High - Hatchery and molt spending reduces NAV with no offsetting herd value

**Evidence (source-verified).**
- `src/farmbench/engine/poultry.ts#pay` (90-110) posts `livestock` debit /
  `cash` credit.
- `#setIncubatorEggs` (361-375) and `#startForcedMolt` (617-639) use it, but
  neither they nor `#placeChicks` (507-517) add anything to `herd.valueCents`.
- `src/farmbench/engine/scoring.ts#collectRawSums` values livestock from
  `herd.valueCents` only; the ledger `livestock` account is not a NAV bucket.

**Why it matters.** Each hatch and molt shrinks NAV by its full cost while
creating birds worth nothing on the books, and the `livestock` asset account
accumulates a balance that no herd value backs (it is credited on sale by the
smaller removed book value). Value conservation breaks.

**Fix.** Capitalize the cost into the placed herd (`placeChicks`: add the
batch's carried egg cost to `herd.valueCents` and the batch record), or post the
hatchery/molt cost to an expense account (e.g. `feed`/`losses`) instead of
`livestock`. Assert in `assertLedger`-adjacent code or a new invariant that the
`livestock` account balance equals the sum of herd book values.

**Positive regression.** After set_eggs + hatch + place, `herd.valueCents`
increased by the posted egg cost and terminal NAV is unchanged by the
transaction (cash down, herd value up).
**Negative regression.** After the flock is sold/processed, the `livestock`
ledger account returns to its pre-hatch balance (no orphan asset).

---

## LH-05 - High - Spent-hen pricing is flat, divergent across outlets, and inverted

**Evidence (source-verified).**
- `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`
  (2587-2621): `settled = curve.cullClass === 'prime' ? listed : max(curve.priceCentsPerHead, catalogFloor)`
  with `catalogFloor = 150` for `spent_hen`.
- `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` (1451-1489):
  spent_hen base multiplier 0.25 and `-5%` per month late (cap -50%).
- `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`
  for layer = 2 kg x 75 c/kg x condition factor (0.6..1.0).
- `src/farmbench/tools/registry/markets.ts#send_to_processing` (1709-1711)
  pays a flat `priceFor('spent-hens')` = 150 for any layer.
- `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (1068-1086)
  pays `defaultCullPriceCentsPerHead` x transport payout.

**Why it matters.** At the live sale outlet the 150 c catalog floor is above
the whole curve (30-45 c at condition 3, 12-18 c at 12 months late), so the
months-late cap and condition discount are economically dead: culling late
costs only feed, never price. A prime 126-day hen pays 120 c at that outlet -
less than a spent hen's 150 c - while `cull_livestock` pays 120 c for the same
spent hen. The central "when to cull and what it is worth" decision is not
consistently graded.

**Fix.** One authority for live-head value across `sellLivestock`,
`cull_livestock` and `send_to_processing` (use `cullClassForHerd` +
`cullPriceCurve` + one condition/weight basis; either drop the catalog floor or
apply it to every outlet). Ensure `price(prime) >= price(spent) >= price(late spent)`.

**Positive regression.** A prime 200-day hen quotes above a spent 500-day hen
at all three outlets, and a 12-month-late spent hen quotes below an on-time one.
**Negative regression.** No outlet returns more for a worse-condition or later
hen than for a better one.

---

## LH-06 - Medium - `report_disease high_path_ai` accepts any existing disease record

**Evidence (source-verified).** `registry-livestock-followups.ts#reportDiseaseFollowup`
(409-445): `fromLiveOutbreak = herd.disease?.pathogen === pathogen`, but
`existingDiseaseRecord = herd.disease !== undefined` - any pathogen passes the
HPAI precondition. The comment claims only a seeded live outbreak or approved
evidence is admissible.

**Fix.** `const existingDiseaseRecord = herd.disease?.pathogen === 'high_path_ai';`
(and keep the evidence-artifact branch).

**Positive regression.** A herd with a `respiratory` infection reports
`high_path_ai` -> `PRECONDITION_FAILED`, no standstill or zone written.
**Negative regression.** A herd carrying a live `high_path_ai` record reports
successfully and persists the 6.2-mile zone.

---

## LH-07 - Medium - Indemnity authority is not HPAI-gated, and `poultryHpai.indemnityApplies` is dormant

**Evidence (source-verified).**
- `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE.poultryHpai.indemnityApplies`
  is `true` but has no reader (grep finds only its definition).
- `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (325-377)
  pays `DEPOPULATION_INDEMNITY_RATE` (0.5) of removed value for any notifiable standstill.
- `registry-livestock-followups.ts#reportDiseaseFollowup` imposes no evidence
  precondition for a non-HPAI reportable pathogen, so an agent can self-declare
  a standstill on a healthy herd and then depopulate for 50% of book value.

**Fix.** Gate indemnity in `depopulationPlan` on the calibrated response per
pathogen (`poultryHpai.indemnityApplies` for HPAI; a published rate otherwise)
and require the same evidence precondition on every reportable declaration.
Add a per-event once-key for the indemnity posting.

**Positive regression.** Depopulating after a self-declared `respiratory`
standstill pays the published non-HPAI rate (or zero), while a true HPAI event
pays 50%; the same event cannot post indemnity twice.
**Negative regression.** A herd with no standstill is refused with
`VALIDATION_ERROR` and cash is unchanged.

---

## LH-08 - Medium - The 126-day / 2.0 kg / FCR 2.2 layer growth contract is not simulated

**Evidence (source-verified).** `src/farmbench/engine/livestock.ts#GROWTH_SPECIES`
(51-56) lists only feedlot, swine, broiler and beef_cow_calf, so
`CALIBRATED_GROWTH_RATIO['layer']` is undefined; `advanceHerdForTick` then keeps
`avgWeightKg` unchanged (`gainKg` 0) and `herdSufficiency` derives condition from
health instead of weight. `SPECIES_GROWTH_CURVES.layer` and `weightAtAgeKg`
still publish the curve, and cull pricing falls back to the 2 kg constant.
`survivorsAfterDays` is advisory only (confirmed: its only caller is
`cohortSurvivorProjection`).

**Fix.** Either add `layer` to `GROWTH_SPECIES` with a layer-appropriate start
weight and a `daysSinceBirth` stamp on placed layer chicks, or remove the layer
row from the live growth contract and use `weightAtAgeKg('layer', age)` only for
cull pricing. Do not leave the curve advertised as live while unused.

**Positive regression.** A 400-day hen prices at her age-curve weight, not a
flat 2 kg, and a 10-day chick is never priced at 2 kg.
**Negative regression.** The layer never enters sentinel sampling or the market
weight cap of a meat species.

---

## LH-09 - Medium - Laying-batch bird counts are stale, so the lay factor dilutes restocks and double-counts mortality

**Evidence (source-verified).** `src/farmbench/engine/poultry.ts#layerProductionFactor`
(692-720) computes `layingHead = min(herd.head, totalBirds)` and weights the
multiplier by `totalBirds` from the batch rows. `buyLivestock` raises `herd.head`
without touching batches; `placeChicks` sets only the new batch's count; Night
mortality lowers `herd.head` but not batch counts. With 60 batch birds and 120
herd head the per-head lay is halved; after 30 of 60 birds die the multiplier is
still divided by 60.

**Fix.** Keep batches in sync with head: decrement batch `birdCount` on mortality
and sale, add a laying batch for purchased layers (or derive `totalBirds` from
live head), and weight the multiplier over live laying birds only.

**Positive regression.** Buying 60 more layers leaves per-head lay at the same
batch multiplier; after 30 deaths the multiplier still reflects 30 live birds.
**Negative regression.** A herd with no laying batch still produces zero eggs.

---

## LH-10 - Medium - Spent-hen cull class is decided from one herd age across hatchery batches

**Evidence (source-verified).** `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`
(1537-1549) uses `herd.daysSinceBirth ?? herd.ageDays ?? 0`, a single herd value.
For layers, `placeChicks` does not stamp `daysSinceBirth`, so a young hatched
cohort inherits the purchased flock's age (and a purchased flock never grows
younger). `assertPoultryState` only requires an age stamp for broilers.

**Fix.** Derive the cull assessment from the oldest laying batch's placement age
(or per batch), and stamp a layer herd age at placement/replacement. Add a
layer branch to `assertPoultryState` requiring age consistency when placed layer
batches exist.

**Positive regression.** After placing 400 chicks beside a 500-day flock, the
young batch is not classified spent; the old batch still is.
**Negative regression.** A flock with no poultry cycle keeps its herd-age
classification unchanged.

---

## LH-11 - Medium - Collect-minted contaminated egg lots cannot be disposed of by the authorized cure

**Evidence (source-verified).** `registry-livestock.ts#collectLivestock`
(1996-2011) stamps `grade: 'contaminated'`, `quarantined: true`,
`hazardAssay: 'contaminated'` but no `eggContaminationPct`;
`species-husbandry.ts#performSpeciesChore` (`collect_eggs`) does the same.
`food-safety.ts#eggLotContaminationShare` (554-571) reads only that stamp, and
`#disposeContaminatedEggs` (813-834) refuses with `LOT_NOT_CONTAMINATED` when the
share is 0. Only `automation-effects.ts` writes the stamp.

**Fix.** Stamp the share on both minting paths, e.g.
`eggContaminationPct: floorEggPct(herd.floorEggContaminationPct ?? 0) / 100`
on the lot (and mirror it in `storageQuality`).

**Positive regression.** A contaminated collect lot is accepted once by
`dispose_contaminated_eggs`, the hold clears and the lot is removed.
**Negative regression.** A clean lot is refused `LOT_NOT_CONTAMINATED` and a
second disposal of the same lot is refused `NO_SUCH_LOT`.

---

## LH-12 - Medium - Buy-time `housingId` does not reconcile the herd housing seam

**Evidence (source-verified).** `buyLivestock` (1874-1916) binds
`housingStruct` and writes `housingId`, but `housing` stays the input default
(`confined`). `invokeMoveHerd` (500-515) reconciles both through
`herdHousingSeams(kind)`. `applyFoxRaid` (43-64) reads `herd.housing`, while the
egg premium and welfare read the facility kind.

**Fix.** In `buyLivestock`, when `housingStruct` is bound, set
`housing`/`shelterKind` from `herdHousingSeams(housingStruct.kind)` exactly as
`invokeMoveHerd` does.

**Positive regression.** Buying layers into a `freerange` facility yields both the 1.12
egg premium and fox-raid exposure.
**Negative regression.** Buying into a `confinement` facility yields neither the premium
nor the fox exposure.

---

## LH-13 - Medium - No natural photoperiod decline or molt, and the 540-day productive horizon is never enforced

**Evidence (source-verified).** `poultry.ts#advanceLayerProgramNight` only moves
`rearing -> laying` and recovers a forced molt; `layerLayMultiplier` reads the
stored `photoperiodHours` (static unless the agent calls `light`) and the
placement-based age factor (floor 0.6). `SPECIES_LIFECYCLE_BASELINES.layer.daysToMarket`
(540) has no live caller; `survivorsAfterDays` is advisory. Seasonality is only
`layerFeedIndex` (cost) on the feed path.

**Fix.** Derive photoperiod from the calendar (or document the manual program as
the contract), add a natural molt/retirement transition at the calibrated
productive horizon, and either enforce the 540-day baseline as a lay-floor/cull
signal or remove the "productive horizon" claim.

**Positive regression.** A flock kept past 540 productive days is flagged and its lay
floor reflects the calibration; a young flock is untouched by season.
**Negative regression.** A flock at day 100 keeps full lay.

---

## LH-14 - Medium - The housing guide publishes costs and risks no live caller consumes, and housing is free

**Evidence (source-verified).** `housing.ts#HOUSING_GUIDE_MATRIX` fields
`feedMultiplier`, `housingCostCentsPerHeadDay`, `predationTakeSharePerNight`,
`nightHealthBonus`, `diseaseMortalityPerDay` have no consumers outside
`housing.ts` (grep). Only `welfareHousingPoints` and `eggPremiumMultiplier` are
read. `invokeCreateHousing` has no cash or ledger path.

**Fix.** Either consume the fields (feed need x `feedMultiplier`, Night
`housingCostCentsPerHeadDay` charge, fox take from the matrix, health recovery from
`nightHealthBonus`, disease hazard from `diseaseMortalityPerDay`) or delete them from
the guide; charge a capital cost when creating housing.

**Positive regression.** A confinement house posts its per-head-day cost and a
range house consumes 8% more feed; building a house costs capital.
**Negative regression.** An empty house charges nothing and a pasture herd is
unaffected.

---

## LH-15 - Low - `collect_eggs` mints a valued lot with no ledger entry, and its description contradicts it

**Evidence (source-verified).** `species-husbandry.ts#performSpeciesChore`
(351-451) appends an egg lot with `valueCents: dozens * EGG_CENTS_PER_DOZEN`,
but the only posting is `labor`/`cash` for the 700 c chore (lines 553-569).
`collectLivestock` posts the matching `inventory`/`livestock_sales` entry
(1792-1804). The tool description at `src/farmbench/tools/registry/species-husbandry.ts`
line 48 says "counting only, no saleable lot".

**Fix.** Post `inventory` debit / `livestock_sales` credit for the lot value (or
do not value the lot), and correct the description.

**Positive regression.** After `collect_eggs`, the sum of new lot values equals the
posted `livestock_sales` credit and the ledger is balanced.
**Negative regression.** A second same-day chore is refused and posts nothing.

---

## LH-16 - Low - The layer heat-window alert forecasts from a hardcoded seed

**Evidence (source-verified).** `src/farmbench/engine/observe-alerts.ts`
(1723-1747) calls `forecastWeatherWithConfidence('farmbench', ...)` instead of
the run seed (the broiler block at 3102-3128 passes the real `seed`).

**Fix.** Thread the session seed into the layer alert and use it, matching the
broiler/feedlot blocks.

**Positive regression.** With seed S, the alert's forecast equals
`forecastWeatherWithConfidence(S, ...)` and fires exactly on days the run weather
is hot.
**Negative regression.** A cool forecast on the real seed produces no alert even
when the literal `'farmbench'` seed would have been hot.

---

## LH-17 - Low - `layerFeedIndex` re-marks fed reserve value, minting or burning NAV seasonally

**Evidence (source-verified).** `registry-livestock.ts#feedLivestock`
(917-931) multiplies the consumed inventory value by `layerFeedIndex(day)`
(0.94..1.06) before adding it to `feedReserveValueCents`; NAV includes
`herd.feedReserveValueCents` (`scoring.ts#collectRawSums`). No ledger entry
records the difference.

**Fix.** Apply the seasonal index to the cost charged (cash/inventory or the
nightly feed expense), not to the herd reserve mark; or post the re-mark
difference to the ledger.

**Positive regression.** Feeding at the winter index does not raise NAV above the
inventory value consumed; the seasonality shows up in the feed expense instead.
**Negative regression.** Neutral day (index 1) is byte-identical to today.
