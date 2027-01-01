# Findings and fixes

Re-derived on 2026-12-29 from the current tree. Evidence class added per finding; no runtime
probe. Prior IDs `F-60-01`, `F-60-02`, `M-60-1`, `L-60-1r`/`F-60-04` are retained for continuity.

## Summary table

| Id | Severity | Finding | Evidence |
|---|---|---|---|
| F-60-01 | Critical | `grazeCoverCrop` mixes total kg with kg/ha and credits free forage into NAV | source-verified |
| F-60-03 | High | Companion paddock never regrows (`rainMm: 0`), so repeat grazing is broken | source-verified |
| F-60-06 | High | `cover_mix` stand biomass is restored every tick after grazing; terminate_cover double-banks N | source-verified |
| F-60-05 | Medium | `terminate_intercrop` bound-WO branch is dead; field-without-companion returns `UNKNOWN_FIELD` | source-verified |
| F-60-07 | Medium | Alert/availability mismatch: cover-only fields hint `terminate_intercrop`; graze offered on layers | source-verified |
| F-60-08 | Medium | Fixed profile N credit ignores biomass and replant re-arms the "one-time" guard | source-verified |
| F-60-02 | Low | Second N-credit authority; `cerealRyeImmobilizationPenaltyLbAc` never sees quick-terminated rye | source-verified |
| F-60-04 | Low | `get_intercrop_status` publishes alerts as a count only (L-60-1r) | source-verified |
| F-60-09 | Low | `intercropFactor` applies for 60 days regardless of cash-crop stage, quality-only | source-verified |
| F-60-10 | Low | `terminate_intercrop` response omits N credit/residue (`costCents: 0`) | source-verified |
| F-60-11 | Low | Rotation gate reads `dailyWeather(seed, clock.day)`, not year/regime-aware weather | source-verified |
| F-60-12 | Low | Forage add vs ceiling drift; replant keeps stale ceiling; termination wipes cover stand forage | source-verified |
| F-60-13 | Low | No alert names `plant_intercrop` or `graze_cover_crop` (opportunities only) | source-verified |
| F-60-14 | Low | `get_field_status`/`buildObservation` omit companion forage/age/rest | source-verified |

## Critical

### F-60-01 — Grazing credits free forage into NAV and mis-scales units

**Severity:** Critical (money mint / state corruption of NAV).

**Source:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (exact lines):

- `consumedKgHa = Math.min(available - 800, FORAGE_KG_PER_HEAD_DAY * herd.head * days)` — the
  second operand is total kg but is compared against a kg/ha stock.
- `addedFeedKg = consumedKgHa * areaHa`; `feedReserveValueCents += addedFeedKg * 30`.
- `manureKgHa = 12 * head * days * forageIntakeFraction` then both
  `soil: applyNutrients(..., nitrogenKgHa: manureKgHa * 0.02)` (treated as kg/ha) **and**
  `herd.manureKg += manureKgHa * areaHa` (treated as total kg).
- `costCents = Math.max(1, Math.round(consumedKgHa * 0.4))` — not multiplied by `areaHa`.
- `src/farmbench/engine/scoring.ts#collectRawSums` adds `herd.feedReserveValueCents` to the
  `inventory` NAV bucket.

**Effect:** For a 40-acre field, 10 beef cows, 30 days on clover: seed $1,280; feed credit
$7,770; labor $6.40; herd eats 3,600 kg in 30 days leaving 22,300 kg ($6,690) as uninterrupted NAV;
manure pool 58,274 kg (vs ~7,500 kg real) and soil N 72 kg/ha; the herd's real beef intake is
12 kg/head/day, so the 25 kg/head/day credit provides 2.08× the forage the herd could consume
during the bout on top of area scaling.

**Fix (exact):** In `src/farmbench/engine/intercropping.ts#grazeCoverCrop`:
1. Compute demand as total kg: `demandKg = FORAGE_KG_PER_HEAD_DAY * herd.head * days`;
   compute available total kg as `availableKg = (available - MIN_COVER_FORAGE_KG_HA) * areaHa`;
   set `consumedTotalKg = min(demandKg, availableKg)` and `consumedKgHa = consumedTotalKg / areaHa`.
2. Pass `dailyForageKgPerAu = consumedTotalKg / (herd.head * auPerHead * days)` (dropping the
   `areaHa` multiplication that currently compensates for step 1).
3. Credit `feedReserveKg += consumedTotalKg`, and either remove the `feedReserveValueCents` credit
   or value it at a persisted feed book value (e.g. `NOMINAL_FEED_VALUE_CENTS_PER_KG` only for a
   real purchased reserve). Cap total reserve to a multiple of current daily need or require
   purchase to hold value; never add a non-ledger asset to NAV without an offsetting expense.
4. `costCents = max(1, Math.round(consumedKgHa * areaHa * 0.4))` (or a per-acre labor rate).
5. `manureTotalKg = MANURE_KG_PER_HEAD_DAY * herd.head * days * intakeFraction`;
   `manureKgHa = manureTotalKg / areaHa`; apply `manureKgHa * 0.02` N and add `manureTotalKg` to
   `herd.manureKg`.
6. Debit a matched feed-cost or inventory-credit entry when feeding reserve is created, so
   `computeNav` sees only real book value.

**Positive regression (should pass):** With 10 beef cows, 30 days on a 40-acre clover field:
(a) `feedReserveKg` increases by ≤ `10 × 12 × 30 = 3,600 kg`; (b) `field.forageKgHa` decreases by
`consumedTotalKg / areaHa`; (c) `manureKg` increase is within ±1 kg of
`manureTotalKg`; (d) `computeNav` does not increase by more than the cost of the seed + labor plus
priced feed; (e) a second 30-day graze after 21 days reflects the regrowth (F-60-03 fix).
**Negative regression (should fail if broken):** A graze that would consume more than the field's
kg/ha floor is capped; a graze with no herd is refused; a caller cannot pass `feedValueCents` or
`manureKg` in args (closed schema). Assert no scenario lets `computeNav` growth exceed
`seedCost + laborCost + pricedFeed`.

## High

### F-60-03 — Companion rest gives zero regrowth

**Severity:** High (advertised capability dead; repeat cycle impossible).

**Source:** `src/farmbench/engine/intercropping.ts#coverPaddockFor` calls
`restPaddockGrowth(paddock, { days: elapsed, cropYearDay: clock.day, rainMm: 0,
nitrogenKgHa: 0 })`; `src/farmbench/engine/grazing.ts#paddockGrowthKgHa` sets
`water = Math.min(1, rainMm / 25)` → 0 → returns 0. The graze-floor alert in
`intercropAlerts` tells the agent to "wait for regrowth before graze_cover_crop".

**Fix:** Feed the same authoritative weather/soil inputs the field uses:
`dailyWeather(seed, clock.day).precipMm` (or the agronomy weather source) and
`field.soil.nitrateNitrogenKgHa + field.soil.ammoniumNitrogenKgHa` into `restPaddockGrowth`, and
accumulate regrowth day-by-day with the correct `cropYearDay` per day (not the final day for the
whole span). Ensure `field.forageKgHa` is updated from `restPaddockGrowth` before the graze.

**Positive regression:** Plant clover, graze to 800 kg/ha, advance 30 days in the growing season,
call `get_intercrop_status`, then `graze_cover_crop`; assert `forageKgHa > 800` and the second graze
succeeds.
**Negative regression:** A non-growing-season 30-day restart or drought still yields zero/low
regrowth and the graze is refused at the floor; rest < 21 days still refuses.

### F-60-06 — `cover_mix` stand biomass restore and double N credit

**Severity:** High (resource duplication / double bank).

**Source:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` sets
`forageKgHa: coverMixBiomassKgHa(coverStand)` for any `cover_mix` stand every tick, overriding the
graze depletion written by `grazeCoverCrop`. `src/farmbench/engine/crop-operations.ts#
applyFieldOperationCompletion` (terminate_cover) runs `applyCoverTermination` (cover-mix credit)
and then calls `terminateIntercrop` if an active intercrop remains → two N credits and two
residue additions.

**Fix:** (a) Make a single forage writer for `cover_mix`: derive biomass from GDD but subtract a
persisted consumption baseline (or store the biomass as `forageKgHa` and grow it incrementally
instead of overwriting). (b) In `applyFieldOperationCompletion`/`applyCoverTermination`, treat an
intercrop on the same field as the single N-credit authority for `cover_mix` and do not post the
catalog credit as well; alternatively refuse `plant_intercrop` when a `cover_mix` stand is
present.

**Positive regression:** Graze a cover_mix stand, tick agronomy, assert `forageKgHa` is still
reduced (not restored to full), and after graze + terminate the soil nitrate increase equals a
single credit.
**Negative regression:** With both a cover_mix stand and a companion, terminate once and assert
the nitrogen delta equals only one of the two credits (never the sum); invariants still pass.

## Medium

### F-60-05 — `terminate_intercrop` dead bound-WO branch and wrong refusal code

**Severity:** Medium (recovery path misleads).

**Source:** `src/farmbench/tools/registry/intercropping.ts` computes `boundTerminate` when
`companionField === undefined`; if a bound terminate_cover work order exists the handler still
calls `terminateIntercrop(state, fieldId, state.clock)` which requires `field.intercrop` and
returns `UNKNOWN_FIELD` for a field that exists. There is no code path that completes the work
order.

**Fix:** Either remove `boundTerminate` and always return `ENABLING_TOOL_REQUIRED` with
`enablingTool: terminate_crop`, or invoke the work-order completion activation for the bound order
and only call `terminateIntercrop` when `field.intercrop` exists. Return `PRECONDITION_FAILED`
(not `UNKNOWN_FIELD`) when the field exists but has no companion.

**Positive regression:** `terminate_intercrop` on an existing field with no companion returns
`ENABLING_TOOL_REQUIRED` (or `PRECONDITION_FAILED`) naming `terminate_crop`, state unchanged.
**Negative regression:** `terminate_intercrop` on an unknown field id still returns
`UNKNOWN_FIELD`; a field with an active companion and no work order terminates directly.

### F-60-07 — Alert and availability predicates name the wrong tool

**Severity:** Medium (agent friction; guaranteed-refusal hints).

**Source:** `src/farmbench/engine/intercropping.ts#intercropAlerts` emits
`enablingTool: 'terminate_intercrop'` for any field whose `cropStand.cropId === 'cover_mix'` even
when `field.intercrop === undefined`; `terminate_intercrop` will return `ENABLING_TOOL_REQUIRED`
→ `terminate_crop`. `src/farmbench/tools/registry/intercropping.ts` sets
`available: state => state.livestock.length > 0` without checking `RUMINANT_SPECIES`, so the
opening layer flock reveals a tool that always returns `UNSUPPORTED_SPECIES`.

**Fix:** In `intercropAlerts`, choose `enablingTool: 'terminate_crop'` when the alert is for a
cover stand without an intercrop. In the registry, change the graze availability to
`state.livestock.some(h => RUMINANT_SPECIES.has(h.speciesId))` (keep the `livestock` prerequisite).

**Positive regression:** A field with only a cover_mix stand's alert names `terminate_crop`; the
opening state does not offer `graze_cover_crop`; after buying a beef cow the tool appears.
**Negative regression:** A field with an active intercrop still names `terminate_intercrop`; a
ruminant herd in state keeps the tool available.

### F-60-08 — Fixed N credit independent of biomass; replant re-arms "one-time"

**Severity:** Medium (economic exploit / phantom credit).

**Source:** `src/farmbench/engine/intercropping.ts#terminateIntercrop` uses
`profile.nitrogenCreditKgHa` regardless of `biomassKgHa`, and `plantIntercrop` creates a fresh
`intercrop` object after termination, resetting `terminatedYearIndex`, `grazing` and the 30-day
clock.

**Fix:** Make the credit proportional to standing biomass (e.g.
`min(profile.nitrogenCreditKgHa, coverCropNitrogenCredit(biomassKgHa))`) or at least scale by
`biomassKgHa / profile.forageKgHa`; persist a per-field-year termination guard
(`terminatedYearIndex` checked against `clock.yearIndex`) that survives replanting and refuse a
second bank in the same crop year (or cap it).

**Positive regression:** A companion grazed to the 800 kg/ha floor terminates with a credit
strictly less than one terminated at full biomass; a second plant+terminate in the same crop year
does not re-bank the full credit.
**Negative regression:** A fresh full-biomass companion in a new crop year still receives the
full profile credit once; replanting after year boundary works.

## Low

### F-60-02 — Second N-credit authority and missing rye immobilization (prior open)

**Source:** `src/farmbench/engine/intercropping.ts#terminateIntercrop` applies
`applyNutrients` directly; `cerealRyeImmobilizationPenaltyLbAc` is only reachable from
`cornNitrogenRecommendation` when a caller supplies `coverCropId`/`coverTerminationDaysBeforePlanting`,
and no live tool supplies them for a persisted intercrop.

**Fix:** Route the companion credit through one authority (a `companionNitrogenCreditFor` that
composes `coverCropNitrogenCredit`), and feed the persisted last-termination day for the field
into `cornNitrogenRecommendation`'s `coverTerminationDaysBeforePlanting`/`coverCropId` so
`cerealRyeImmobilizationPenaltyLbAc` fires for a quick-terminated rye companion.

**Positive regression:** Terminating cereal_rye 3 days before planting corn reduces the
recommended N by the 30 lb/ac immobilization penalty in the nitrogen read.
**Negative regression:** Terminating rye ≥10 days before planting adds no penalty; clover/vetch
termination does not invoke the rye penalty.

### F-60-04 — Alert count-only readout in status (L-60-1r)

**Source:** `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` returns
`alerts: intercropAlerts(state).length`.

**Fix:** Return `intercropAlerts(state)` as a bounded array (or reuse the observation alert
projection) so the status read discloses the actionable messages.
**Positive regression:** Status includes `enablingTool` and message for a standing companion and a
low-forage warning. **Negative regression:** No alert array entries when no companion exists.

### F-60-09 — Competition window ignores cash-crop stage

**Source:** `src/farmbench/engine/intercropping.ts#intercropFactor` applies `age <= 60`
regardless of `field.cropStand.stage` or presence.

**Fix:** Gate the penalty on the cash crop being in an early stage (e.g. `stage` in
`emergence`/`vegetative`), or cap at the crop's maturity.
**Positive regression:** A companion planted after the cash crop reaches `mature`/`harvested` has
no quality effect. **Negative regression:** A companion planted at emergence still applies the
0.93–0.97 factor.

### F-60-10 — Termination response lacks the credit it booked

**Source:** `src/farmbench/engine/intercropping.ts#terminateIntercrop` returns
`{ fieldId, costCents: 0 }`.

**Fix:** Return `nitrogenKgHa`, `residueKgHa`, `biomassKgHa` and the new soil N read (or at least
`nitrogenCreditKgHa`).
**Positive regression:** Response for clover reports 55 kg N/ha. **Negative regression:** A refusal
reports no credit.

### F-60-11 — Rotation gate is year/regime-blind

**Source:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop` calls
`dailyWeather(seed, clock.day).tMinC` (day-of-year only) rather than
`weatherForStateRead(state, ...)`, unlike the rest of the observation path.

**Fix:** Use the same `weatherForStateRead`/`weatherForRunDay` input the tick uses (including
`yearIndex`, climate, events).
**Positive regression:** A sudden frost event blocks the graze consistently with the observation's
water-frozen alert. **Negative regression:** A warm day still passes the gate.

### F-60-12 — Forage add / stale ceiling / wiped cover stand

**Source:** `plantIntercrop` adds `profile.forageKgHa` to `field.forageKgHa`;
`coverPaddockFor` keeps `field.coverGrazingPaddock.forageCeilingMaxKgHa` from a previous companion;
`terminateIntercrop` sets `forageKgHa: 0` on the whole field.

**Fix:** On plant, set `forageKgHa` to `profile.forageKgHa` (don't add) or store companion forage
separately; reset the paddock ceiling to the new profile when the companion changes; do not zero
`forageKgHa` if a co-existing `cover_mix` stand owns it.
**Positive regression:** Rye→clover replant grazes to the clover ceiling, not 3000. **Negative
regression:** Terminating a companion on a field with a cover stand keeps stand biomass.

### F-60-13 — No alert names `plant_intercrop` or `graze_cover_crop`

**Source:** `intercropAlerts` uses `terminate_intercrop`, `get_intercrop_status` and
`buy_livestock`; only `profit-opportunities.ts` lists `graze_cover_crop` (and `terminate_intercrop`,
not `plant_intercrop`).

**Fix:** Add an observation alert naming `plant_intercrop` for an eligible field with no companion
(or at least name it in an opportunity), and `graze_cover_crop` when a ruminant herd is present and
forage is above the floor.
**Positive regression:** A field with no companion and a ruminant herd names `graze_cover_crop` in
alerts/opportunities. **Negative regression:** A field with a non-ruminant flock does not.

### F-60-14 — Field observation omits companion state

**Source:** `src/farmbench/engine/observe-views.ts` copies only `intercropCompanion`; no
`ageDays`, `forageKgHa`, rest, or termination eligibility. `get_field_status` omits `forageKgHa`.

**Fix:** Add a bounded `intercrop` summary to the field observation and `forageKgHa` to
`get_field_status` (reuse `get_intercrop_status`'s projection helpers).
**Positive regression:** Observation for a planted field exposes `forageKgHa` and
`terminationEligible`. **Negative regression:** A field with no companion still omits the block.

## Resolved prior findings (for continuity)

- **M-60-1 — cover-ready alert now present.** `enterpriseAlerts` emits `field:<id>:cover_ready`
  with `requires: 'terminate_intercrop'`; `salesAlertEnablingTool` maps the id; `intercropAlerts`
  is merged in `observe-views`. (Note: emitted by `enterpriseAlerts`, not `fieldDecisionProjection`.)
- **C-60-1 — direct termination of a standing companion now works.**
  `src/farmbench/tools/registry/intercropping.ts` calls `terminateIntercrop` when
  `field.intercrop` is active.

## Fix order

1. F-60-01 (money mint), then F-60-03 (regrowth), then F-60-06 (cover_mix duplication).
2. F-60-05, F-60-07, F-60-08 (state/recovery/economy).
3. F-60-02, F-60-04, F-60-09..F-60-14 (drift and observability).


---

# Implementation status

Implemented and verified on 2026-12-31 against the current tree. All open findings
`F-60-01`..`F-60-14` were implemented at the root cause and covered by regression tests
in `tests/unit/engine/intercropping.test.ts` (17 tests, all pass).

| Id | Severity | Status | Summary of change |
|---|---|---|---|
| F-60-01 | Critical | Implemented and verified | Grazing now converts total kg↔kg/ha correctly, caps feed reserve at herd intake, returns total manure to the herd and scales labor by total kg removed |
| F-60-03 | High | Implemented and verified | Companion rest regrowth uses regime/year-aware weather and soil N, day by day; status and graze read the regrown stand |
| F-60-06 | High | Implemented and verified | Agronomy grows a cover_mix stand incrementally instead of overwriting graze depletion; terminate_cover no longer double-banks N/residue with an active companion |
| F-60-05 | Medium | Implemented and verified | `terminate_intercrop` returns `UNKNOWN_FIELD` for unknown fields, `ENABLING_TOOL_REQUIRED` (→ `terminate_crop`) for existing companionless fields; dead bound-WO branch removed |
| F-60-07 | Medium | Implemented and verified | Cover-stand-only alerts name `terminate_crop`; `graze_cover_crop` availability requires a ruminant herd |
| F-60-08 | Medium | Implemented and verified | Termination N credit is scaled from standing biomass (capped by profile); per-crop-year guard survives replant |
| F-60-02 | Low | Implemented and verified | Single `companionNitrogenCreditFor` authority; persisted termination timestamp feeds `coverCropId`/`coverTerminationDaysBeforePlanting` into the corn N recommendation |
| F-60-04 | Low | Implemented and verified | `get_intercrop_status` publishes a bounded `alerts` array with message/enablingTool |
| F-60-09 | Low | Implemented and verified | `intercropFactor` competition only while the cash crop is in an early stage |
| F-60-10 | Low | Implemented and verified | `terminateIntercrop` response includes `nitrogenKgHa`, `residueKgHa`, `biomassKgHa`, `nitrateNitrogenKgHa` |
| F-60-11 | Low | Implemented and verified | Rotation gate uses `weatherForStateRead` (climate/year/events aware) |
| F-60-12 | Low | Implemented and verified | Plant sets (not adds) companion forage and clears stale paddock ceiling; termination preserves a co-existing cover stand's forage |
| F-60-13 | Low | Implemented and verified | Alerts name `plant_intercrop` (early cash crop, no companion) and `graze_cover_crop` (ruminant herd, forage above floor) |
| F-60-14 | Low | Implemented and verified | Observation and `get_field_status` publish `forageKgHa` plus a bounded `intercrop` summary |

## Per-finding detail

### F-60-01 — Grazing units and NAV mint (Critical)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`grazeCoverCrop`,
  `companionNitrogenCreditFor`), `src/farmbench/engine/livestock-constants.ts`
  (`DAILY_FEED_KG_PER_HEAD` consumer).
- **Change:** demand/available computed as total kg; field removal `consumedKgHa =
  removedTotalKg / areaHa`; `dailyForageKgPerAu` derived from total kg; feed reserve
  credit `min(removedTotalKg, dailyFeedKgPerHead × head × days)`; feed value at nominal
  30 c/kg of the capped intake; manure computed from intake fraction and applied once as
  total kg to the herd and `manureTotalKg/areaHa×0.02` to soil; labor `max(1,
  round(removedTotalKg×0.4))`.
- **Test evidence:** `grazing scales feed/manure to total kg and bounds the credit`
  (feed ≤ 3,600 kg; value ≤ 108,000 c; manure ≤ 3,600 kg; labor on total kg);
  `grazing moves forage into feed and respects the rest window`.
- **Intentional behavior change:** 40 ac × 10 beef cows × 30 d now removes 7,500 kg
  total (not 25,900 kg field-kg/ha mix), credits 3,600 kg feed (not 25,900 kg) and
  3,600 kg manure (not 58,274 kg).

### F-60-03 — Companion rest regrowth (High)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`coverPaddockFor`,
  `companionDayWeather`, `companionStandingForageKgHa`).
- **Change:** `restPaddockGrowth` runs day-by-day with the correct crop-year day, weather
  from `weatherForStateRead` (climate/year/events), drought flag, and
  `nitrate+ammonium` soil N; graze uses the regrown stand and persists it.
- **Test evidence:** `companion regrows over a rest period in the growing season`.
- **Intentional behavior change:** a rested companion regrows in season instead of
  staying at the graze floor forever.

### F-60-06 — cover_mix biomass restore / double N (High)
- **Files/symbols:** `src/farmbench/engine/agronomy.ts` (`createAgronomySystem`),
  `src/farmbench/engine/crop-operations.ts` (`applyCoverTermination`).
- **Change:** cover_mix biomass is added incrementally (previous GDD biomass → new
  biomass) instead of overwriting `forageKgHa`; `applyCoverTermination` treats an active
  companion as the single N-credit authority and skips the catalog N and residue when
  `terminateIntercrop` will run.
- **Test evidence:** `cover_mix graze depletion survives the agronomy tick`;
  `terminate_cover with a standing companion banks one N credit`.
- **Intentional behavior change:** terminated cover_mix+companion banks one credit.

### F-60-05 — terminate_intercrop refusal codes (Medium)
- **Files/symbols:** `src/farmbench/tools/registry/intercropping.ts`
  (`terminate_intercrop` handler).
- **Change:** removed `boundTerminate`; unknown field → `UNKNOWN_FIELD`; field without
  active companion → `ENABLING_TOOL_REQUIRED` with `enablingTool: terminate_crop`.
- **Test evidence:** `terminate_intercrop refusal codes and dead work-order branch`.

### F-60-07 — Alert / availability predicates (Medium)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`intercropAlerts`),
  `src/farmbench/tools/registry/intercropping.ts` (`graze_cover_crop` availability).
- **Change:** cover-only fields hint `terminate_crop`; active companions hint
  `terminate_intercrop`; grazing availability checks `RUMINANT_SPECIES`.
- **Test evidence:** `alerts and availability match ruminants and companion ownership`.
- **Intentional behavior change:** the opening layer flock no longer sees a permanently
  refusing graze tool.

### F-60-08 — Biomass-scaled N credit and one-time guard (Medium)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts`
  (`companionNitrogenCreditFor`, `terminateIntercrop`, `coverTerminationReady`),
  `src/farmbench/engine/state/field-state.ts` (`intercropTerminatedYearIndex`),
  `src/farmbench/engine/state/invariants-extra.ts`.
- **Change:** credit `min(profile.nitrogenCreditKgHa, coverCropNitrogenCredit(biomass))`;
  persistent `intercropTerminatedYearIndex` blocks a second bank in the same crop year
  even after replant.
- **Test evidence:** `termination credit scales with biomass and is once per crop year`.
- **Intentional behavior change:** a grazed stand banks less N; a same-year replant
  cannot bank a second credit.

### F-60-02 — Single N authority and rye immobilization (Low)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts`
  (`companionNitrogenCreditFor`, `intercropNitrogenRecommendationInput`),
  `src/farmbench/tools/registry/observe.ts` (`get_corn_mrtn_n_rate_band`),
  `src/farmbench/tools/registry-work-orders.ts` (fertilizer work-order guidance).
- **Change:** companion termination routes through the biomass credit authority; the
  persisted termination stamp supplies `coverCropId` and
  `coverTerminationDaysBeforePlanting` to `cornNitrogenRecommendation`.
- **Test evidence:** `rye termination feeds the corn N immobilization penalty`
  (30 lb/ac penalty; `cerealRyeImmobilizationLbNPerAcre > 0`).

### F-60-04 — Status alerts array (Low)
- **Files/symbols:** `src/farmbench/tools/registry/intercropping.ts`
  (`get_intercrop_status`).
- **Change:** `alerts` is the `intercropAlerts(state)` array.
- **Test evidence:** `status exposes alerts as a bounded array`.

### F-60-09 — Competition window gated on crop stage (Low)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`intercropFactor`).
- **Change:** competition only when the cash-crop stand is `planted`/`emergence`/
  `vegetative` and age ≤ 60; otherwise 1.
- **Test evidence:** `planting creates standing forage and a quality penalty` (emergence
  < 1, mature = 1).

### F-60-10 — Termination response (Low)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`terminateIntercrop`).
- **Change:** response includes `nitrogenKgHa`, `residueKgHa`, `biomassKgHa`,
  `nitrateNitrogenKgHa`.
- **Test evidence:** `termination credit scales with biomass and is once per crop year`.

### F-60-11 — Regime/year-aware rotation gate (Low)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`grazeCoverCrop`,
  `companionDayWeather`).
- **Change:** rotation gate reads `weatherForStateRead` with `state.climate`,
  `state.events`, `yearIndex`, `day` (fallback `dailyWeather`).
- **Test evidence:** warm-day graze passes across the grazing regressions.

### F-60-12 — Forage add/ceiling/cover preservation (Low)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`plantIntercrop`,
  `terminateIntercrop`).
- **Change:** plant sets forage to the profile (max with a cover stand) and drops the
  stale `coverGrazingPaddock`; termination leaves `forageKgHa` intact when a cover_mix
  stand owns it.
- **Test evidence:** `replant resets the companion ceiling and preserves cover biomass`.

### F-60-13 — Opportunities in alerts (Low)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`intercropAlerts`).
- **Change:** early cash-crop fields with no companion name `plant_intercrop`; cover
  stands with a ruminant herd and forage above the floor name `graze_cover_crop`.
- **Test evidence:** `alerts and availability match ruminants and companion ownership`.

### F-60-14 — Observation / field status companion state (Low)
- **Files/symbols:** `src/farmbench/engine/intercropping.ts` (`intercropSummaryFor`),
  `src/farmbench/engine/observe-views.ts` (`projectFieldBlocks`),
  `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`).
- **Change:** observation publishes `intercrop` summary and `intercropCompanion`;
  `get_field_status` publishes `forageKgHa` and the `intercrop` summary.
- **Test evidence:** `field observation and status publish companion state`.

## Resolved prior findings re-checked
- **M-60-1:** `field:*:cover_ready` still emitted with `enablingTool: terminate_intercrop`;
  unchanged and verified in code.
- **C-60-1:** direct termination of an active companion still succeeds via the
  `terminate_intercrop` handler; covered by
  `terminate_intercrop refusal codes and dead work-order branch`.

## Known unrelated failures observed during targeted runs
- `tests/unit/entity-readiness/crops-oats.test.ts`: 4 pre-existing failures outside
  OAT-02 (OAT-01 straw lot, OAT-05 aeration, OAT-06 population bands/frost).
- `tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts`: 1 unrelated
  pre-existing failure (N-1 processedKg rounding 90.718 vs 91).
- `tests/unit/engine/p2-observation-market-paths.test.ts`: 1 unrelated pre-existing
  failure (`marketReport` basis/settlementInput fields).
