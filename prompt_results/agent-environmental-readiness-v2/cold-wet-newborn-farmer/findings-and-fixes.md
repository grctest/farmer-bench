# Findings and fixes - cold, wet newborns (re-audit)

Prompt 24, re-run after remediation. Static audit: lat.md docs, README.md and
`src/` were read; no tests, check chain or 365-day simulation was executed.
Evidence labels: **source-verified** (read in current source), **committed-artifact**
(committed data/reference file), **runtime-probed** (none here), **historical**
(carried from the previous report, not re-probed).

Prior finding ids are kept (`H1`, `M1`-`M3`, `L1`, `L2`). New findings are
`N1` onward. Severity is re-decided against current code, not inherited.

## Resolved since previous audit

- **None of the six prior findings is fully resolved.**
- **M2 is partially resolved:** herd-level death counts are now attributed to
  per-head records by risk order (`src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`,
  death selection at lines ~407-467: `mortalityHealthRisk`, injury, then
  `mortalityConditionScore`). The brooder/creep loss *count* still comes from
  `newbornHeadFor` (see N1), so cause-level attribution is still absent.
- **Verified-correct baseline holds** (this was the prompt author's claim, not a
  prior finding): `assessColdWetNewborn`, `assessBrooder` and `assessCreepZone`
  exist in `src/farmbench/engine/livestock-ration.ts` and the Night pass applies
  their results to health, gain/yield and head loss
  (`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` lines ~442-594;
  head loss applied in `src/farmbench/engine/livestock-tick.ts` lines ~985-987).
  **source-verified**
- The prompt's remediation inventory is only partly accurate: `MOVEMENT_RECORD_CAP`
  exists but is a documented dead duplicate of `HERD_MOVEMENT_CAP`
  (`lat.md/nutrient-herd-detail.md` line 43), `DISPOSAL_COMPOUND_DEADLINE_DAYS`
  exists but only feeds the preview readout (settlement derives the deadline from
  `deadStockDeadlineHours`, `src/farmbench/engine/livestock-husbandry.ts` lines
  ~1528, 1572-1573, 1603-1619), and `WELFARE_MINIMUM_STANDARD` is live (`50`,
  `src/farmbench/engine/livestock-constants.ts` line 8). **source-verified**

## Open findings

### High

#### H1. The bedding-dry window still contradicts itself, now across three readers

- Status: **Still present** (prior H1).
- Evidence: settlement uses `beddingDryFor(herd, clockOrdinal)` with
  `BEDDING_DRY_DAYS = 7` on the absolute ordinal
  (`src/farmbench/engine/livestock-husbandry.ts` lines 693, 773-792; called at
  line 560 with `beddingAgeDays` at line 586 and from
  `src/farmbench/tools/registry/foundation.ts` lines 380-383). The newborn
  alert still computes
  `clock.day - beddingDay <= 2` from the raw day, ignoring `yearIndex`
  (`src/farmbench/engine/observe-alerts.ts` lines 1789-1791). The herd
  observation computes `clock.day - beddingDay` against `BEDDING_DRY_DAYS`
  (7), also raw-day and year-blind
  (`src/farmbench/engine/observe-views.ts` lines 4202-4212). The care readout
  and welfare component use yet another literal `7` on the ordinal
  (`src/farmbench/engine/care.ts` lines 331-341, 457-470;
  `src/farmbench/engine/livestock-welfare.ts` lines 147-154).
- Impact: at bedding age 3-7 the alert says wet while settlement and the herd
  block say dry. After a year rollover both raw-day readers compute a negative
  age and report dry indefinitely, so `herds[].beddingDry` can say dry while
  `herdCare[].beddingAgeDays` (correct ordinal, `observe-views.ts` line 4795)
  says stale in the same observation. The agent can be warned when nothing
  settles, or unwarned when losses settle.
- Fix: delete the raw-day arithmetic. In `observe-alerts.ts` and
  `observe-views.ts` call
  `beddingDryFor(herd, clock.yearIndex * 365 + clock.day)` (and
  `beddingAgeDays` for the age), import `BEDDING_DRY_DAYS` in `care.ts` and
  `livestock-welfare.ts` instead of the literal `7`, and publish the window on
  the herd readout and in `get_livestock_guide` so one number is visible to the
  agent and enforced by every reader.

#### N1. Newborn loss counts are stale and non-decrementing, so losses repeat and land on adult head

- Status: **New** (source-verified; overlaps the cause side of M2).
- Evidence: `newbornHeadFor` (`src/farmbench/engine/livestock-husbandry.ts`
  lines 139-150) reads `herd.newbornHead`, else `herd.colostrum.newborns`,
  else a caller fallback. `herd.newbornHead` is written only at birth and then
  deleted after 3 days (`src/farmbench/engine/livestock-tick.ts` lines
  1829-1833, 1838-1847). `colostrum.newborns` is only reset when a later birth
  happens in a new year (`src/farmbench/engine/livestock-nutrition.ts`
  `resetColostrumForYear`, lines 423-438, called from `recordHerdBirth`, lines
  440-462) - never when newborns age out or die. The proper live window exists
  in `colostrumStatus` (`windowOpen`, lines 381-404) and is used by the
  colostrum mortality input (lines 406-419), but not by the brooder/creep/
  cold-wet loss paths. `headLost` is subtracted from whole-herd head before
  the Night settlement (`src/farmbench/engine/livestock-tick.ts` lines
  985-987), then reconciled into per-head deaths
  (`detailDeaths = max(deaths, herd.head - updated.head)`, lines 1850-1854).
- Impact: the same newborn count is charged night after night; the count can
  exceed the surviving litter; and the charge is taken from total head, which
  after the first night includes adults. The creep fallback is the worst case:
  `assessCreepZone(..., newbornHeadFor(herd, herd.head))` (husbandry lines
  460-472) uses the *entire herd* when no newborn seam exists, and on the
  farrowing tick the new litter is not yet in `herd` (birth is recorded after
  the discipline pass, lines 1829-1833). An unwarmed creep zone can therefore
  kill `ceil(herd.head * 0.25)` adults on farrowing night, and for a swine herd
  bought at 21 days or less it repeats every night. The cold-wet leg has the
  same fallback (`newbornHeadFor(herd)` defaults to 1, lines 573-579), so a
  calving on a cold-wet night always costs at least one head even with no
  newborn seam.
- Fix: build one newborn-cohort authority
  (`liveNewbornHead(herd, clock)` = tracked newborns that are still alive,
  bounded by `min(herd.head, colostrumStatus.newborns)` while `windowOpen`,
  else 0), decrement/expire it on death and window close, and use it in
  `herdDiscipline` (brooder, creep, cold-wet) and both observation readers.
  Never fall back to `herd.head`. Compute the discipline pass *after* the
  calving birth is added, or pass `birthGain` in explicitly, so a farrowing
  night charges the new litter rather than the dams.

#### N2. The paid `check_brooder` chore sets a temperature `assessBrooder` scores as cold from day 4

- Status: **New** (source-verified).
- Evidence: `performSpeciesChore` sets
  `brooderTempC = max(20, 33 - min(10, daysSinceBirth))` - a 1 C/day fall
  (`src/farmbench/engine/species-husbandry.ts` lines 332-341) - and writes it to
  the herd field the discipline reads (`tickPatch = { brooderTempC }`, applied
  at lines 534-538). `assessBrooder` targets `max(24, 33 - floor(age/7)*3)` and
  calls cold below `target - 3` (`src/farmbench/engine/livestock-ration.ts`
  lines 650-678), applied in `herdDiscipline` lines 442-459. At day 4 the chore
  writes 29 against a 30 C cold threshold; day 7: 26 vs 27; day 10-13: 23 vs 27;
  day 14-20: 23 vs 24. The same reading is below the separate 24-35 C species
  band from day 10 (`species-husbandry.ts` lines 53-57, 980-986), so the Night
  pass also charges `BROODER_HEALTH_PENALTY`.
- Impact: the tool labelled "Check and adjust brooder temperature" actively
  causes 2% head loss per night (plus health) for 17 nights (day 4 to day 20)
  after the agent pays 900 cents for it. A flock can lose roughly a third of its
  birds to the *protective* action.
- Fix: derive the chore's set point from the single brooder authority, e.g.
  `brooderTargetC(daysSinceBirth)` exported from `livestock-ration.ts` and used
  by both `assessBrooder` and the chore (33 C week 1, easing 3 C/week to 24 C).
  Alternatively make the chore adjust toward a caller-supplied set point and
  reject values outside the target ± band. Pin the shared target with a unit
  test.

### Medium

#### M1. Creep warmth still does not reach tracked animals

- Status: **Still present** (prior M1).
- Evidence: `HerdDetailTickInput` carries no creep/brooder/thermal field
  (`src/farmbench/engine/livestock-detail-tick.ts` lines 39-63), and neither
  `advanceHerdDetail` nor `livestock-cohorts.ts` has a creep, brooder or cold
  read (grep). The creep check runs only on the aggregate herd
  (`livestock-husbandry.ts` lines 460-472).
- Impact: with individual detail (the only mode the run config resolves), warming
  the creep zone changes no tracked animal's survival or condition; only the
  aggregate head count moves.
- Fix: thread creep warmth, zone temperature and brooder temperature into
  `HerdDetailTickInput`, give each young animal a bounded cold-exposure score in
  `advanceHerdDetail`, and let that score feed the risk ordering that already
  selects deaths.

#### M2. Brooder/creep losses still derive from an aggregate, not the affected animals

- Status: **Partially resolved** (prior M2).
- Evidence: deaths are now attributed to per-head records by
  `mortalityHealthRisk`/injury/`mortalityConditionScore`
  (`livestock-detail-tick.ts` lines 407-467), but the count itself is still
  `newbornHeadFor(herd, herd.head)` (`livestock-husbandry.ts` lines 452-455,
  465-468) and the selector knows nothing about cold exposure, creep state or
  brooder state.
- Impact: a creep-chilled litter's deaths may be taken from the oldest sick sow
  because she scores worst on health, and the count is wrong to begin with
  (N1).
- Fix: same as M1/N1 - compute the loss per animal from its own exposure and
  remove exactly those animals.

#### M3. Brooder and creep target curves are still unpublished

- Status: **Still present** (prior M3).
- Evidence: `get_livestock_guide` publishes the dairy cycle, TMR components,
  forecast, prerequisites and `LIFECYCLE_VERB_GUIDE`
  (`src/farmbench/tools/livestock/livestock.ts` lines 29-84); no brooder target,
  brooder bands or creep loss share appears anywhere in the guide or in the
  tool descriptions (`livestock-ration.ts` lines 650-704 are engine-internal).
- Impact: the agent cannot know that 33 C is right at day 0 and that 26 C is
  wrong at day 7, nor that an unwarmed creep zone removes 25%.
- Fix: add a `thermalMicroclimate` block to the guide with
  `brooderTargetC(ageDays)`, the cold/hot bands, the 25% creep share and the
  7-day bedding window, all sourced from the engine constants.

#### N3. The creep window is keyed to the dam's age, not the piglets'

- Status: **New** (source-verified).
- Evidence: `creepDue = species swine && (calvedSwine || daysSinceBirth <= 21)`
  (`src/farmbench/engine/livestock-husbandry.ts` lines 460-463).
  `daysSinceBirth` is never reset by a calving: `nextDaysSinceBirth =
  herd.daysSinceBirth + 1` each night (`src/farmbench/engine/livestock-tick.ts`
  lines 1037-1040) and the doc comment says the dam keeps her own age (lines
  791-794). On the farrowing tick the new litter is not yet counted (birth at
  lines 1829-1833), so the check runs exactly once, against the pre-birth head,
  and then never during the 21 days the piglets actually need the creep.
- Impact: the creep mechanic protects the wrong cohort on the only night it
  runs, and provides nothing during the window it names.
- Fix: drive `creepDue` from the newborn window (`colostrumStatus.windowOpen`
  or the live newborn cohort from N1) rather than `daysSinceBirth`, and run it
  after the birth is recorded.

#### N4. Housing creep defaults never reach the herd or the creep loss path

- Status: **New** (source-verified).
- Evidence: `housingFacilityDefaults(kind).creepZoneWarmed`
  (`src/farmbench/engine/housing.ts` lines 171-180; confinement, freestall and
  brooder default `true`, lines 221-268) is read only by the welfare score
  (`src/farmbench/engine/livestock-welfare.ts` lines 121-141). Assigning a herd
  to housing writes `housing`, `shelterKind` and `paddockId` only
  (`src/farmbench/tools/registry/housing.ts` lines 500-514); nothing seeds
  `herd.creepZoneWarmed`.
- Impact: the same swine herd is "creep adequate" to welfare (undefined is
  treated as adequate, `livestock-welfare.ts` line 136) while `assessCreepZone`
  treats undefined as unwarmed and charges chilled losses
  (`livestock-husbandry.ts` line 466). An agent that trusts the welfare read
  loses piglets (N1).
- Fix: seed `creepZoneWarmed`/`brooderTempC` from `housingFacilityDefaults`
  when a herd is housed (or make the loss path read the facility default when
  the herd field is undefined), and make welfare and the loss path share one
  predicate.

#### N5. `predatorProofed` and `airflowHours` are advertised but unreachable through the provider schema

- Status: **New** (source-verified).
- Evidence: the `manage_livestock` description advertises `microclimate
  (brooderTempC, creepZoneWarmed, predatorProofed, airflowHours)`
  (`src/farmbench/tools/livestock/livestock.ts` line 97) and the handler reads
  them (`registry-livestock-husbandry.ts` lines 1193-1205, 1249-1281). The
  per-tool fallback key set for `manage_livestock` in
  `src/farmbench/tools/input-schema-fallbacks.json` contains
  `brooderTempC`, `creepZoneWarmed`, `shelterKind` and `hours`, but not
  `predatorProofed`/`predator_proofed` or `airflowHours`
  (`fallbackArgKeysFor`, `input-schema-fallbacks.ts` lines 1401-1420). No other
  herd-level writer sets `herd.predatorProofed` (grep: only the microclimate
  handler; housing assignment does not copy `housing.predatorProofed`).
- Impact: a schema-conforming tool caller cannot set predator proofing at all,
  and cannot set ventilation through this action; the fox-protection lever is
  advertised but unattainable. The action also has no species/age guard, so it
  will happily charge 2,000-3,000 cents for creep warmth on a layer flock or a
  brooder temperature on swine that no assessment reads.
- Fix: add both keys to the per-tool fallback table (and to `ALL_TOOL_ARG_KEYS`
  if absent), copy `housing.predatorProofed` into the herd when housing is
  assigned, and reject inapplicable settings with a `VALIDATION_ERROR` naming
  the species that supports them (or return an `inapplicable` echo without
  charging).

#### N6. Brooder temperature has two fields, two ranges and only the advisory one expires

- Status: **New** (source-verified).
- Evidence: `herd.brooderTempC` (`src/farmbench/engine/state/herd-state.ts` line
  333) drives `assessBrooder`. A second `speciesDetail.brooderTempC` (line 86) is
  written by the same chore (`species-husbandry.ts` lines 337-338) and is the
  only one expired by the Night pass after the 7-day interval
  (`species-husbandry.ts` lines 970-986). The two are validated with different
  ranges: 20-45 for the herd field
  (`src/farmbench/engine/state/invariants-foundation.ts` lines 261-264) versus
  0-50 for the detail field
  (`src/farmbench/engine/state/invariants-extra.ts` lines 640-643). Nothing
  clears the herd field (grep: no delete/expiry).
- Impact: a stale brooder reading survives for the life of the herd and is applied to every future batch. A reading left hot or cold after a batch is sold silently penalizes the next one on day 0; the readout the agent sees (`inspect`) can show a value that expired in the detail copy but not in the live copy.
- Fix: keep one field (the herd-level one), expire it on the same chore interval, use one validation range, and delete the speciesDetail duplicate (updating `get_species_status` and the w4 test fixture accordingly).

#### N7. Brooder/creep state and cold-snap readiness are not observable

- Status: **New** (source-verified).
- Evidence: `HerdObservation`/`HerdDetailView` carry no `brooderTempC`,
  `creepZoneWarmed` or `predatorProofed` (`src/farmbench/engine/observe-views.ts`
  lines 4042-4079 and the herd block at 4081-4330; grep: no brooder/creep in
  `observe.ts`, `observe-views.ts` or `observe-alerts.ts` outside the bedding
  lines). The only readout is `manage_livestock action=inspect`, which dumps the
  raw herd record (`src/farmbench/tools/livestock/registry-livestock.ts` lines
  262-283).
  `poultryNextActions` has no brooder entry
  (`src/farmbench/engine/poultry.ts` lines 1060-1135). Building a `brooder`
  housing does not seed a brooder temperature (`housing.ts` lines 253-268).
  The only cold alert is the same-day `newborn:cold_wet` alert with the bare
  `manage_livestock` enabling tool (`observe-alerts.ts` lines 1805-1813).
- Impact: the agent must remember every setting it has ever made, with no
  forecast-driven prompt to check brooders, creep zones or bedding before a
  cold-wet night, and no way to see the effective value in the normal
  observation envelope.
- Fix: publish `microclimate: { brooderTempC, brooderTargetC, brooderBand,
  creepZoneWarmed, predatorProofed }` on the herd detail, add a `brooder_check`
  entry to `poultryNextActions` when the brooder is unset or off target, add a
  forecast-driven bedding/brooder/creep alert (using `forecastWeatherWithConfidence`
  as the heat-window alerts already do), and set the alert's enabling tool to
  the effective action (`manage_livestock action=microclimate`,
  `husbandry_task task=bedding`). Seed a brooder temperature when a `brooder`
  housing is assigned.

#### N8. The committed cold-wet lens counterfactual is generic and shared with eleven other lenses

- Status: **New** (source-verified + committed-artifact).
- Evidence: `cold-wet-newborn-farmer` is defined as
  `herdLens(..., HEALTHY, WEAK, ['bedded', 'chilled'])`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 895-898),
  where `HEALTHY`/`WEAK` are `{ healthPct: 100|45, valueCents: 600000|200000,
  feedReserveValueCents: 40000|5000 }` (lines 762-771) applied to the first
  livestock herd (lines 336-346). It never reads bedding, brooder, creep or
  weather. In `docs/reference/scripted-year-baseline.json` the careful/control
  hashes for this lens are identical to eleven other lenses (including
  `livestock-cold-winter-ration-farmer`, `seasonal-predation-farmer` and
  `stock-water-freezing-farmer`), all reporting `deltaCents: 418333, pass:
  true`. **committed-artifact**
- Impact: the committed "cold-wet" evidence only proves that NAV prices herd
  health and book value; it cannot show that cold-wet protection is what moves
  the result. The profit stage cannot be answered from the committed artifact.
- Fix: give the lens its own transform - bedded vs wet bedding and warmed vs
  unwarmed brooder/creep on the first young herd - and regenerate the baseline
  so the careful/control hashes are unique to this lens.

### Low

#### L1. Neonatal losses still have no cold-specific memo or cause

- Status: **Still present** (prior L1).
- Evidence: brooder, creep and cold-wet losses flow into
  `HUSBANDRY_DISCIPLINE` notices carrying only the assessment text
  (`src/farmbench/engine/livestock-tick.ts` lines 988-1001) and into the generic
  `HERD_ATTRITION` notice whose cause ladder has no cold/creep/brooder branch and
  defaults to "age and background loss"
  (`src/farmbench/engine/livestock.ts` lines 629-666). No ledger memo names the
  cause; the write-down is one aggregate entry (lines 671-681).
- Impact: the agent cannot reconcile which deaths came from cold exposure,
  brooder fault, creep chill or something else, which blocks deciding what to
  fix.
- Fix: tag `HerdDiscipline.headLost` by cause, add the cause to the notice and
  to the write-down memo (one memo per cause), and add a `cold_wet`/`brooder`/
  `creep` branch to the `HERD_ATTRITION` cause ladder.

#### L2. The bedding window is species-blind

- Status: **Still present** (prior L2).
- Evidence: one global `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts` line
  693) serves every species, while bedding sensitivity is per species
  (`WELFARE_SPECIES_BANDS`, lines 735-749: sheep/beef/dairy/layer sensitive,
  broiler/feedlot/swine not).
- Impact: a dry-window expectation that is wrong for some species; welfare and
  cold-wet use the same number for different reasons.
- Fix: move the window onto the species welfare band and read it through
  `beddingSensitiveSpecies`.

#### N9. Bedding protection has no cash or material cost

- Status: **New** (source-verified).
- Evidence: `CARE_TASK_SPECS.bedding` is `{ hours: 0.5, costCents: 0,
  healthDelta: 0.5 }` with no `wageAccount` and no inventory lot
  (`src/farmbench/engine/care.ts` lines 69-75); the animal-care handler posts no
  cost and binds no wage for bedding
  (`src/farmbench/tools/registry/animal-care.ts` lines 443-603). The only cost
  is 0.5 crew hours against the phase budget (lines 489-525).
- Impact: keeping bedding dry is essentially free, so the profit trade-off the
  lens is supposed to measure (spend on protection vs lose newborns) is
  one-sided: the rational agent always beds. It also means the bedding leg
  cannot fail through economics, only through forgetting.
- Fix: consume a straw/bedding lot (or charge a published cost per head) in
  `husbandry_task task=bedding`, and give it a wage account so owner/crew time
  is priced like other chores.

#### N10. `assessColdWetNewborn` defaults missing weather to mild

- Status: **New** (source-verified).
- Evidence: `tMinC` falls back to `10` and `precipMm` to `0` when absent or
  non-finite (`src/farmbench/engine/livestock-ration.ts` lines 1298-1303), which
  makes `coldFactor` 0 and returns `SHELTER_OK`. Callers with no weather
  (`todayWeather === undefined` in `environmentalReadinessAlerts`,
  `observe-alerts.ts` lines 1797-1801) silently get "no risk".
- Impact: a missing weather read is indistinguishable from a warm dry day, so a
  cold-wet risk can be suppressed by an observability failure.
- Fix: return an explicit `UNKNOWN` code (or `COLD_WET_RISK` with a
  `basis: 'missing-weather'` note) when temperature is absent, and keep the
  mild default only for unit fixtures that opt in.

#### N11. Dead outputs and constants remain in the cold-wet path

- Status: **New** (source-verified).
- Evidence: `HerdDiscipline.coldWetRisk` is produced
  (`livestock-husbandry.ts` lines 102, 558, 568, 608) but no consumer reads it
  (grep: only the foundation tool's separate assessment and the desktop parser).
  `BROODER_AMBIENT_DRIFT_C_PER_TICK` is exported and never used
  (`livestock-husbandry.ts` line 695). `MOVEMENT_RECORD_CAP` is a legacy
  duplicate with no callers (`src/farmbench/engine/livestock-cohorts.ts` line 71;
  `lat.md/nutrient-herd-detail.md` line 43). `DISPOSAL_COMPOUND_DEADLINE_DAYS`
  (2) is used only by `disposalCompoundingPreview`
  (`livestock-husbandry.ts` lines 1528, 1603-1619) while `staleDisposalClock`
  uses `deadStockDeadlineHours(severity)/24` (lines 1572-1573), so the preview's
  deadline is not the settlement's.
- Impact: dead code and a preview that quotes a different deadline than the
  charge it previews.
- Fix: delete `coldWetRisk` and `BROODER_AMBIENT_DRIFT_C_PER_TICK` (or wire
  them), delete `MOVEMENT_RECORD_CAP`, and have the preview call the same
  deadline helper as `staleDisposalClock`.
