# Findings and fixes - drought pasture failure

Re-audit after remediation, static only: `lat.md` docs, `README.md` and `src/` were
read; no tests, no check chain and no 365-day season run were executed. Evidence
labels: **source-verified** (read from `src/`), **committed-artifact** (read from
a committed JSON/report artifact), **runtime-probed** (none here), **historical**
(prior report claim). No runtime probe was run in this audit.

The prompt's post-remediation claims were checked against current source:
`DROUGHT_DEARTH_SEVERITY` (`src/farmbench/engine/bees.ts` line 96) and
`WELFARE_MINIMUM_STANDARD` (`src/farmbench/engine/livestock-constants.ts` line 8)
exist and are consumed. "Settlement paths share one drought authority" is only
true inside the livestock tick: the agronomy rain/crop-kill path, water-rights
severity and the apiary severity ladder still resolve drought differently. "The
drought factor readout is published" is true but `get_herd_status` computes it
from the climate regime alone. "The counterfactual is present" is true, but the
`drought-pasture-failure-livestock-farmer` lens is a generic soil N/P/K patch, not
a drought scenario.

## Resolved since previous audit

Fully resolved: **none**. Carried-finding status against current code:

| Id | Status | One-line evidence |
|---|---|---|
| H1 | Still present | `src/farmbench/tools/registry/foundation.ts#herdStatus` lines 694-696 pass `state.climate?.regime?.kind === 'drought'` to `droughtForageFactor`, while `src/farmbench/engine/livestock.ts#createLivestockSystem` line 403 uses `droughtActiveForState`. |
| M1 | Still present | `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` line 400 sizes water with `animal.daily_water_l_per_head / 4` and line 431 prints that number; `reserveQualityReport` has no drought input at all. |
| M2 | Partially resolved | The ET path (`agronomy.ts` line 1280/1952) and the herd observation (`observe-views.ts` line 4299) now use `droughtActiveForState`, but agronomy rain suppression (`agronomy.ts` lines 1275-1279, 1410), `droughtSeverityForState` (`water-rights.ts` line 393), the apiary ladder (`bees.ts` lines 1111-1121), `forage.ts` lines 939-941 and `herdStatus` still carry separate notions. |
| L1 | Still present | `livestock-tick-helpers.ts` lines 354-356 apply a flat boolean `1.5`; `droughtSeverityForState` is never passed to livestock. |
| L2 | Partially resolved | `observation.disaster` now lists active events and missing documents (`disaster-recovery-view.ts` lines 136-232), but no notice/alert is pushed on declaration, and the drought `EVENT_WATCH` notice points at `scout_field` (`events.ts` lines 102-122, 339). |

No **Critical** findings. The lens is live; the failures are information, reachability
and a dead hazard, not a broken tick.

## High

### H1. Herd-status drought readout still uses regime-only drought

- Status: carried, still present. **source-verified**
- Evidence: `src/farmbench/tools/registry/foundation.ts#herdStatus` lines 694-696
  computes `droughtForageFactor(state.climate?.regime?.kind === 'drought')`.
  The settlement path `src/farmbench/engine/livestock.ts#createLivestockSystem`
  line 403 resolves `droughtActiveForState(state, context.completedClock)`
  (`src/farmbench/engine/events.ts#droughtActiveForState` lines 471-479 = event OR
  regime). The herd observation in `src/farmbench/engine/observe-views.ts` lines
  4299-4301 publishes the same field name from the resolved predicate, so the
  tool and the observation can disagree in the same tick.
- Impact: a declared drought event in a non-drought regime is settled with 1.5x
  water need and 10% pasture regrowth while `get_herd_status` reports
  `droughtForageFactor: 1` and normal cover days. The agent under-prepares
  exactly when the engine charges it.
- Fix: in `herdStatus` call `droughtActiveForState(state, state.clock)`; add a
  `drought: { active, source: 'event' | 'regime', severity, waterNeedMultiplier }`
  block and a test that a drought event alone flips both the tool and the
  observation.

### H2. `severe_drought` is a catalogued event with no mechanical consumer

- Status: new. **source-verified** (catalog, calibration metadata and engine)
- Evidence: `src/farmbench/catalog/data/events/events.json` defines
  `severe_drought` (annual probability 0.1, 40 ticks, affected weather/agronomy/
  livestock) beside `drought` (0.12, 28 ticks). `lat.md/events-markets.md` line 35
  and `lat.md/weather.md` line 74 publish "severe drought 0.10 (1-in-10)", and
  `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` lines 346-352
  give it a PDSI trigger and a 0.4-0.6 yield-loss band. Searching all of `src`
  finds `severe_drought` only in those two files. Every drought gate checks the
  literal `'drought'`: `droughtActiveForState` (`events.ts` lines 471-479),
  `droughtSeverityForState` (`water-rights.ts` lines 393-402), apiary dearth
  (`bees.ts` lines 1111-1121), and `FORAGE_DISASTER_EVENTS`
  (`disaster-aid.ts` lines 13-20) plus prevented-planting/force-majeure ids
  (`insurance-engine.ts` lines 97-115) omit it.
- Impact: the one documented severe drought declares, appears in `get_events`
  and inflates the compound hazard count, but raises no livestock water demand,
  does not wither pasture, curtails no well and cannot be aid-claimed. An agent
  that trusts the event name over-prepares, and one that ignores it is right by
  accident.
- Fix: one dependency-free `DROUGHT_EVENT_IDS = ['drought','severe_drought']`
  used by every drought gate (or normalise `severe_drought` to `drought` when the
  event is created), add it to `FORAGE_DISASTER_EVENTS`,
  `PREVENTED_PLANTING_EVENT_IDS` and the bee/forage ladders, and map its severity
  into the shared severity function.

### H3. `claim_disaster_aid`'s required `kind` argument is absent from its provider schema

- Status: new. **source-verified**, **committed-artifact**
- Evidence: `src/farmbench/tools/registry/disaster-aid.ts` lines 91-100 read
  `kind` and reject anything outside `feed|grazing`; the description (line 90)
  never names `kind`. The tool has no hand-written schema and no
  `REQUIRED_TOOL_ARGS` entry (`src/farmbench/tools/registry.ts`, no match for
  `claim_disaster_aid`), so `fallbackInputSchema` ->
  `mutationToolArgKeys` (`registry.ts` lines 392-413) drops it. The committed
  provider schema in `docs/reference/tools/programs-4.json` confirms: no `kind`
  property. `loss_day` is advertised while the handler only reads `lossDay`
  (`disaster-aid.ts` lines 110, 149-151).
- Impact: a native tool-calling agent cannot discover or send `kind`; the first
  call returns `VALIDATION_ERROR` with `allowed: ['feed','grazing']`, so the
  primary forage-aid claim path is unusable from the advertised surface.
- Fix: name the argument in the description (`kind: feed|grazing`) or add
  `REQUIRED_TOOL_ARGS['claim_disaster_aid'] = [['kind']]`; also accept the
  advertised `loss_day` spelling in the handler.

### H4. Herd-targeted livestock water/feed actions cannot be expressed in the advertised schemas

- Status: new. **source-verified**, **committed-artifact**
- Evidence: `src/farmbench/tools/livestock/livestock.ts` registers
  `manage_livestock` (lines 92-101) and `manage_water` (lines 184-198) with
  descriptions that never contain the word "herd"; `manage_water` also never
  names litres/quantity. The handlers need `herdId` (`registry-livestock.ts`
  lines 258-260) and `quantityL` (`registry-livestock.ts` lines 2091, 2414-2415).
  The provider schemas confirm the loss: `docs/reference/tools/livestock.json`
  has no `herdId`/`herd_id` for `manage_livestock`, and
  `docs/reference/tools/livestock-2.json` has neither `herdId` nor `quantityL`
  for `manage_water` (both **committed-artifact**). Contrast `husbandry_task`,
  which keeps `herd_id` only because `animalCareToolEntries` appends a
  prerequisite note mentioning a herd (`animal-care.ts` lines 2364-2376).
- Impact: from the advertised surface, `manage_water action=fill` always
  validates as `quantityL` 0, and `manage_livestock` water/feed/treat/sell
  actions hit `UNKNOWN_ID`; the drought water-refill loop is unreachable for a
  schema-following caller.
- Fix: append a prerequisite note naming `herd_id` to both descriptions (the
  `PREREQUISITE_NOTE` pattern), name `quantityL` in `manage_water`'s
  description, or add `REQUIRED_TOOL_ARGS` groups for them.

## Medium

### M1. Drought 1.5x water need is missing from reserve readouts, alerts and the shortfall notice

- Status: carried, still present. **source-verified**
- Evidence: `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` (`livestock-reserves.ts`
  line 63) is consumed in exactly three places: `livestock-tick-helpers.ts`
  lines 354-356 (intake need), `care.ts` lines 637-642 (care credit ceiling) and
  `registry-livestock.ts` lines 2425-2435 (fill ceiling). It is absent from
  `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` (line 400 sizes
  `waterNeedL`, line 431 prints "X L needed"), from `reserveQualityReport`
  (`livestock-reserves.ts` lines 295-377, no drought parameter), from
  `reserveAlerts` (lines 792-860), from `herdRationStatus`
  (`livestock-ration.ts` lines 1546-1576), from `herdDecisionProjection`
  (`observe-alerts.ts` lines 4156-4163) and from `get_herd_status`
  (`foundation.ts` lines 384-393, 433-445). `sizeWater`
  (`livestock-ration.ts` lines 474-495) sizes troughs by head, not demand.
- Impact: during drought the engine drains water at 1.5x and prices mortality
  from the 1.5x sufficiency, but every readout says the reserve lasts 33% longer
  than it will, and the "water under one day"/stock-water notices fire one
  third late. `lat.md/nutrient-herd-detail.md` lines 65-68 claim the roll-up
  shares the same need that drives mortality; it does not.
- Fix: add an optional `drought?: boolean` (or resolved `waterNeedMultiplier`)
  to `reserveQualityReport`, `reserveAlerts`, `herdRationStatus` and
  `herdHasTickReserves`, multiply `dailyWaterL`, and publish the effective
  per-head need plus the multiplier in `get_herd_status`.

### M2. Multiple drought notions remain across systems

- Status: carried, partially resolved. **source-verified**
- Evidence: `droughtActiveForState` = event OR regime (`events.ts` lines
  471-479); `droughtSeverityForState` = event only (`water-rights.ts` lines
  393-402, consumed for lot grading at 488, the advisory outlet projection at
  610 and irrigation well capacity at 1804);
  agronomy rain suppression and the seedling drought kill use the event-only
  `drought` (`agronomy.ts` lines 1275-1279, 1410, 1615) while ET uses
  `droughtForEt` (lines 1280, 1952); apiary has its own ladder
  event 0.8 / regime 0.6 / dry streak (`bees.ts` lines 1111-1121);
  `forage.ts` lines 939-941 duplicates the event-or-regime check inline;
  `herdStatus` is regime-only (`foundation.ts` lines 694-696).
- Impact: in a drought-regime year with no event, livestock demand is 1.5x but
  well curtailment, outlet grade docks, apiary forage and crop rain suppression
  all see zero drought; in an event-only drought, agronomy suppresses rain but a
  regime year does not, and the herd tool reports no drought.
- Fix: one `droughtNow(state, clock)` returning
  `{ active, source: 'event' | 'regime' | 'both', severity }` resolved once per
  tick, and one severity function consumed by water rights, apiary, agronomy
  and livestock.

### M3. `get_disaster_aid_status` hides active eligible events until a filing exists, and its `kind` argument is unreachable

- Status: new. **source-verified**, **committed-artifact**
- Evidence: `disasterAidStatus` (`disaster-aid.ts` lines 272-339) returns a row
  only when `aidFilingFor` exists and already contains the kind's required
  documents (lines 295-301); otherwise the event disappears. The tool
  description (`quotes.ts` line 921) promises "active eligible events". The
  handler reads `kind` (`quotes.ts` lines 922-926) but the read-tool narrowing
  (`registry.ts` lines 346-389) drops it because it is not an id and not in
  `READ_ARG_ALLOWLIST` (lines 304-328); `docs/reference/tools/observe-6.json`
  confirms no `kind` property. It therefore always reports `feed`.
- Impact: after a drought declaration the focused aid tool shows nothing to
  act on until the agent has already filed documents; grazing status is
  unreachable. `observation.disaster.events` has the pre-filing rows
  (`disaster-recovery-view.ts` lines 136-232), but the agent must know to look
  there.
- Fix: include active eligible events with `filed: false` and
  `missingDocuments`, keep the filed ledger fields when present, and add `kind`
  to the description or allowlist.

### M4. Rotation rest regrows pasture at the full non-drought rate

- Status: new. **source-verified**
- Evidence: `restHousingPaddock` (`src/farmbench/tools/registry/housing.ts` lines
  207-241) calls `restPaddockGrowth` with `{ days: 7, cropYearDay }` only -
  no drought flag and no rain. `restPaddockGrowth` (`grazing.ts` lines 335-378)
  then calls `paddockGrowthKgHa` with default `rainMm: 12` and
  `nitrogenKgHa: 40`, giving water 0.48, N 0.8, so up to about 21.6 kg/ha/day
  for seven days (~151 kg/ha). The nightly path does pass drought
  (`livestock.ts` lines 450-460), where growth falls to ~2.2 kg/ha/day
  (`grazing.ts` lines 203-208). `rotate_pasture` reaches the rest path at
  `housing.ts` lines 752-757.
- Impact: rotating during a declared drought hands the vacated paddock roughly
  seventy drought-days of regrowth, directly offsetting pasture failure.
- Fix: pass the resolved drought flag and `runWx.precipMm` (or the cached
  paddock growth inputs) into `restHousingPaddock` and through to
  `restPaddockGrowth`.

### M5. `farmAcreageForAid` double-counts pasture acres

- Status: new. **source-verified**
- Evidence: `disaster-aid.ts#farmAcreageForAid` lines 133-141 sums
  `field.acres + field.pastureAcres`, but `validatePastureAssignment`
  (`housing.ts` lines 572-604, especially 586-588) bounds `pastureAcres` to the
  field's own `acres`. Pasture is a use of the field, not extra land.
- Impact: every disaster-aid acre cap and recovery ceiling is inflated by the
  assigned pasture acreage; with half the farm in pasture the cap is ~1.5x the
  real acreage, so `maxAcres` and `recoveryCapCents` over-pay.
- Fix: use `field.acres` once (or `Math.max(acres, pastureAcres)` per field) and
  add a regression with a pasture-assigned field.

### M6. Filing documents requires all three evidence ids while status and claim publish per-kind pairs

- Status: new. **source-verified**
- Evidence: `file_disaster_aid_documents` (`logistics.ts` lines 2227-2236)
  requires every id in `REQUIRED_AID_DOCUMENTS` (`disaster-aid.ts` lines 57-59:
  feed_inventory, pasture_records, loss_evidence). `aidRequiredDocuments(kind)`
  (lines 240-245) returns only feed_inventory or pasture_records plus
  loss_evidence, and both `disasterAidStatus` (line 284) and
  `claim_disaster_aid` (registry/disaster-aid.ts lines 154-158) use the per-kind
  pair.
- Impact: an agent that follows the published status contract files two
  documents and is refused with `MISSING_DOCUMENT` for the other kind's
  evidence; the contract is contradictory.
- Fix: give `file_disaster_aid_documents` a `kind` argument and require
  `loss_evidence` plus that kind's document, or document the union requirement
  explicitly.

### M7. `get_extreme_outlook` throws a harness error for `eventId=drought`

- Status: new. **source-verified**
- Evidence: `src/farmbench/tools/registry/events.ts` lines 109-137 call
  `extremeAnnualProbability(eventId)` unconditionally and
  `extremeTriggerBasis(eventId)` when `includeDeclaredTrigger` is true.
  `calibrated-weather.ts#extremeAnnualProbability` lines 440-448 and
  `#extremeTriggerBasis` lines 416-420 throw `RangeError` for an unknown id,
  and the extreme is registered as `severe_drought` (lines 346-352), not
  `drought`. The handler has no guard.
- Impact: an agent asking about the drought it just saw in `get_events` gets a
  `HARNESS_ERROR` (unexpected `RangeError` classification, `tool-domains.md`
  line 37), which is recorded as a harness fault rather than an agent mistake.
- Fix: accept `drought` as an alias of `severe_drought`, and return
  `VALIDATION_ERROR` with `allowedExtremeIds` for unknown ids.

### M8. Forage aid pays on self-declared document ids with no measured loss

- Status: new. **source-verified**
- Evidence: `file_disaster_aid_documents` (`logistics.ts` lines 2176-2255)
  validates only that document ids are members of `DISASTER_AID_DOCUMENT_IDS`,
  that the event covers the claimed loss day, and that acres fit the (inflated)
  farm acreage; it does not check that a feed inventory or pasture record
  exists. `evaluateDisasterAid` (`disaster-aid.ts` lines 379-548) then checks
  event linkage, the 30-day notice, document-id agreement with the filing,
  acres, the recovery cap and the pool - never an actual herd or forage loss.
  `claim_disaster_aid` posts the receivable and `gov_payments` at claim time
  (registry/disaster-aid.ts lines 257-273).
- Impact: a drought declaration plus three string ids is enough to book aid,
  so an agent can claim the maximum without any dead head, feed drawdown or
  pasture loss; the only bound is the inflated acreage cap.
- Fix: require at least one persisted loss signal (herd mortality/death
  movements, feed-reserve drawdown, or pasture standing-forage decline since
  declaration) and cap payment at a multiple of it, or add a seeded audit that
  can claw back unsupported claims.

## Low

### L1. Drought severity does not scale livestock demand

- Status: carried, still present. **source-verified**
- Evidence: `livestock-tick-helpers.ts` lines 354-356 use a flat boolean 1.5.
  `droughtSeverityForState` exists (`water-rights.ts` lines 393-402) but is
  event-only and never reaches livestock; the apiary ladder already uses 0.6/
  0.8 (`bees.ts` lines 1111-1121); a `severe_drought` event does not even set
  the boolean (H2).
- Fix: derive the multiplier from one bounded severity curve, e.g.
  `1 + 0.5 * severity`, with severity from the shared `droughtNow` authority.

### L2. No proactive aid alert on drought declaration

- Status: carried, partially resolved. **source-verified**
- Evidence: `stagedEventNotices` (`events.ts` lines 300-355) emits
  `EVENT_WATCH`/`EVENT_WARNING` with `eventEnablingTool(affectedSystems)`
  (lines 102-122), which for drought (`['agronomy','livestock']`) returns
  `scout_field`. No notice or alert names `file_disaster_aid_documents` or
  `claim_disaster_aid`; grep over `observe-alerts.ts` finds no drought alert.
  The pre-filing block exists only inside `observation.disaster`
  (`disaster-recovery-view.ts` lines 136-232).
- Impact: the agent is pushed to scout crops, not to file aid documents or
  raise water demand, and the 30-day notice clock can run while nothing points
  at it.
- Fix: on drought onset emit a notice naming `file_disaster_aid_documents`
  (and `get_disaster_aid_status`), and let `eventEnablingTool` return all
  affected systems' tools instead of the first.

### L3. The persona counterfactual does not exercise drought mechanics

- Status: new. **source-verified**, **committed-artifact**
- Evidence: `lifecycle-drivers-environmental.ts` lines 918-924 define
  `drought-pasture-failure-livestock-farmer` as a `soilLens` patching soil N/P/K
  between `FERTILE` and `DEPLETED`; it is spread into `COUNTERFACTUAL_LENSES`
  (lines 1613-1614). `ENVIRONMENTAL_LENSES` (lines 22-28) has no drought,
  reserve or aid lens. `docs/reference/scripted-year-baseline.json` records the
  lane on seed 3 with `deltaCents: 142479`, `pass: true` - a soil-fertility
  delta, not drought preparation.
- Fix: add a herd/reserve lens that sets the drought event and a water reserve,
  then compares 1.5x demand against normal (or feed-reserve cover against none),
  and an aid lens that files and claims.

### L4. Field-level pasture regrowth is not season-gated while paddock growth is

- Status: new. **source-verified**
- Evidence: `livestock.ts#createLivestockSystem` lines 462-486 grows
  `field.forageKgHa` every night with stage buckets (`<150` early, `<260` peak,
  else late) and no `isPastureGrowingSeason` check, while
  `advancePaddocksNight` (`grazing.ts` line 430) gates growth to days 1-245
  (`PASTURE_GROWTH_START_DAY`/`END_DAY`, lines 62-64). Day 246-260 is November
  and still gets the full `peak` factor. `winterRationForHousing` treats the same
  window as winter (`grazing.ts` line 605).
- Impact: standing pasture keeps growing through winter (and through a winter
  drought at the reduced factor), overstating grazing reserves and making the
  "pasture failure" readout season-incoherent.
- Fix: wrap the field growth in `isPastureGrowingSeason(day)` (or pass the
  season into the stage choice) so field and paddock regrowth share one clock.

### L5. Reserve read helpers are exported but unreachable

- Status: new. **source-verified**
- Evidence: `publishedReserveStatus` (`livestock-reserves.ts` lines 400-439),
  `publishedGrazingDaysAvailable` (lines 385-391) and
  `reserveCoverageDaysForHerd` (lines 286-292) have no callers outside the
  module (repo-wide source search). No tool publishes grazing-days-available or
  a days-to-mortality projection for a herd; the previous report's "no
  herd-level days until drought mortality projection" remains true.
- Fix: either wire them into `get_herd_status` (with the drought-adjusted need
  from M1) or delete them; a dead readout cannot help an agent decide.

## Checked and working

- `droughtActiveForState` is the settlement predicate inside the livestock
  system: `livestock.ts` line 403 feeds paddock regrowth (451-460),
  field pasture growth (476-481) and herd water sufficiency (1521).
- The 1.5x water demand is applied in live sufficiency
  (`livestock-tick-helpers.ts` lines 354-356), the care credit
  (`care.ts` lines 637-642) and the fill ceiling
  (`registry-livestock.ts` lines 2425-2435), and flows into mortality through
  `settleMortality` (`livestock-tick-helpers.ts` lines 387-494).
- Pasture regrowth collapses to 10% under drought for paddocks
  (`grazing.ts` lines 186-209, 430-438) and fields (`livestock.ts` lines
  476-481), with an extra 2%/day standing-forage wither in the forage night
  pass (`forage.ts` lines 154-167, 939-948).
- Forage aid is a real settlement path: a filing tool, a dedicated claim tool,
  pool and recovery caps, and a receivable that settles through
  `grantReceiptsNight` (`transfers-night.ts` lines 259-326).
- `get_disaster_aid_status` and `observation.disaster` are read-only and post
  no ledger entry.
