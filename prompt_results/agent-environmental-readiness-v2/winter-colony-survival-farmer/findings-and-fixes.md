# Findings and fixes - winter colony survival (re-audit)

Re-audit of the winter-loss / feed-shortfall / queen-failure lens against the
current tree after remediation. **Static audit:** no test, full check chain or
365-day simulation was run, so there is **no runtime probe** in this document.
Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**
(none), **historical**. Line numbers are approximate anchors in the current
tree.

The previous report in this folder held **five** findings (H1, M1, M2, L1, L2).
Status against current code:

- **Resolved:** prior H1, prior L1.
- **Partially resolved:** prior L2.
- **Still present:** prior M1, prior M2 (both downgraded to Low; reasons in the
  entries below).
- **New:** 12 findings (N1-N12).
- **Open after this audit:** 15 - **1 High, 6 Medium, 8 Low**.

The prompt's post-remediation notes were checked claim by claim. Both new
symbols exist (`src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`
at calibrated-livestock.ts:173 and `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`
at bees.ts:96). The note's remaining caveat that "the live winter ration uses
the catalog 15 kg target rather than the calibrated 60 lb reserve" is **stale
and contradicted by current code** (see resolved H1). The calibrated survivor
curve being advisory, and the next queen checkpoint not being exposed, are both
still true.

## Resolved since previous audit

- **Prior H1 - live winter ration target (15 kg) disagreed with the calibrated
  reserve (27.2 kg): Resolved.** `src/farmbench/engine/bees.ts#winterFeedRationKg`
  (bees.ts:98-105) now ignores its `_targetKg` argument and returns
  `calibratedWinterRationKg()` (60 lb / 2.20462 = 27.17 kg,
  calibrated-livestock.ts:545-548). The apiary tick (bees.ts:1127-1129), the
  feed tool (registry-livestock-bees-actions.ts:399-406) and the docs
  (`lat.md/livestock.md`:73) all use that one basis. The catalog still carries
  `winter_feed_target_kg: 15` (apiary.json:19) as an ignored advisory field;
  reconciling it to 27.2 kg would remove the last source of confusion.
- **Prior L1 - feed ETA not in orientation: Resolved.** `feedEtaTicks` is a
  field of `ApiaryObservation` (observe.ts:1669, observe-views.ts:4379),
  `get_apiary_quality` publishes `beeFeedTicksRemaining`
  (foundation.ts:856), and a low-ETA alert exists (bees.ts:922-931). The value
  and the alert threshold carry a unit defect - see N3.

## Open findings

### High

#### N1. No scenario or committed baseline ever runs a populated apiary through a winter

- **Evidence:** the only apiary lifecycle scenario is `apiary-fortnight`
  (scenario-library.ts:119-125), driven by `apiary_season_loop`, which runs
  exactly one chore, `manage_bees inspect` (lifecycle-drivers.ts:919-927), with
  no prelude (`runPhaseLoop`, lifecycle-drivers.ts:1635-1694). The standard
  opening state has `apiary: []` (scenario.ts:790), so the fortnight inspects
  an empty apiary for 14 nectar-season days. No scripted-year step calls
  `manage_bees`, and the winter-colony lens is a lot proxy (N2). The apiary
  driver's only guard is a NAV ratio band of 0.5-2 (lifecycle-drivers.ts:326-337),
  which an idle run passes trivially.
- **Impact:** a regression in the entire winter loop - ration consumption,
  day-365 loss, requeening, Varroa carryover - would change no scenario result
  and no committed baseline. The apiary's end-to-end readiness is asserted but
  not exercised.
- **Fix:** add a winter apiary scenario (or a prelude to `apiary-fortnight`)
  that establishes 2-3 colonies, buys syrup and a queen, runs 365 days across
  day 365 and day 60, and asserts colony count, `springSurvivors`, honey/feed
  balances and the `APIARY_WINTER_LOSS` notice. Point the lens at the real
  settlement instead of a patched lot (N2).

### Medium

#### N2. The published winter-colony lens is a synthetic honey-lot proxy and is not marked `proxy`

- **Evidence:** the `winter-colony-survival-farmer` lens is
  `lotLens(...)` with product `honey` (lifecycle-drivers-environmental.ts:943-950).
  `lotTransform` injects a synthetic inventory lot `CF-LOT` (`quantity: 100`,
  unit `bu`) with `valueCents` 100,000 (careful) or 20,000 (control)
  (lifecycle-drivers-environmental.ts:372-391). `lensSpec` has a `proxy` flag
  that defaults to false (lifecycle-drivers-environmental.ts:236-256) and the
  winter entry does not set it; the committed baseline publishes
  `deltaCents: 80000, pass: true` with no `proxy` field
  (docs/reference/scripted-year-baseline.json:664-672, **committed-artifact**).
  `publishLensCounterfactual` would retain the flag if it were set
  (scenario-library.ts:966-986).
- **Impact:** the "+$800 overwintering delta" is pure inventory valuation: the
  careful and control arms never touch an apiary, never run a tool step and
  always pass. It can mask total breakage of the winter mechanic and it
  contradicts the prompt note that the profitable overwintering lens is
  "resolved".
- **Fix:** either mark the lens `proxy: true` so the artifact is honest, or
  replace the transform with one that sets hive stores, mite load and queen
  status and runs the day-365 Night settlement. Add a regression check: breaking
  `winterLossFraction` must make a non-proxy winter lens fail.

#### N3. `beeFeedTicksRemaining` / `feedEtaTicks` are days, not ticks, and the alert threshold is 4x too late

- **Evidence:** `src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining`
  (operational-rule-helpers.ts:77-92) returns `reserveKg / dailyFeedKg`. Both
  callers pass a **per-day** ration: `dailyRationKg = (calibratedRationKg / winterPhaseCount) * 4`
  (bees-winter-storage.ts:72-76; the same formula in the feed tool,
  registry-livestock-bees-actions.ts:399-406). `winterPhaseCount` is counted in
  phases, `(365 - nectarDays) * 4` (bees.ts:1056-1060), so the result is days.
  The persisted field and API name are `beeFeedTicksRemaining` (bees.ts:279),
  `ApiaryObservation` calls it `feedEtaTicks` (observe.ts:1669), and the alert
  is `entry.beeFeedTicksRemaining < 4 * 14` with the message "winter feed ETA
  is N ticks" (bees.ts:922-931) - i.e. it fires at 56 days, not 14. The unit
  test encodes days (tests/unit/runner/apiary-tools.test.ts:185-192).
- **Impact:** an agent reading "40 ticks" believes it has 10 days when it has
  40; the feed warning arrives up to eight weeks early by its own label.
- **Fix:** rename the value to `feedEtaDays` (or return true phase ticks as
  `reserve / (dailyRationKg / 4)`), fix the alert threshold to the intended
  14 days, and publish both days and ticks in `get_apiary_quality`.

#### N4. `deriveWinterRisk` never compares stores to the calibrated ration, and `get_apiary_quality` hides half the store

- **Evidence:** `src/farmbench/engine/bees.ts#deriveWinterRisk` (bees.ts:334-350)
  sets `feedShort = reserveKg <= 0 || winterFeedDeficitKg > 0 || dearth`. It
  never compares `reserveKg` with `calibratedWinterRationKg()` (27.17 kg,
  calibrated-livestock.ts:545-548). A colony holding 5 kg in winter with no
  deficit recorded yet scores 0 and reads `low`, while its feed ETA is ~34 days
  and the alert threshold (N3) fires. Separately, `get_apiary_quality`
  (foundation.ts:839-898) does not publish `syrupReserveKg`,
  `winterFeedDeficitKg`, `springSurvivors`, `starvationTicks` or the winter
  ration target, although the observation does (observe-views.ts:4409-4423).
- **Impact:** the primary pre-winter band can say "low" on an under-provisioned
  colony, and the tool named for orientation omits the reserve that decides
  winter survival.
- **Fix:** make `feedShort` reserve-vs-target (e.g.
  `reserveKg < calibratedWinterRationKg() * remainingWinterFraction`), include
  the ETA in the band, and add the omitted fields plus `winterRationKg` to
  `get_apiary_quality`.

#### N5. Any live colony counts as a full hive for pollination, regardless of population

- **Evidence:** `src/farmbench/engine/bees.ts#effectiveHives` (bees.ts:781-795)
  adds `(healthPct / 100) * placementFactor` for every colony with
  `population > 0`. Contract delivery only requires `population > 0 && healthPct > 0`
  (bees.ts:1712-1736), and contract coverage uses the colony **count**
  `fulfilledColonies / requiredHives` (bees.ts:1776-1779). A 100-bee colony at
  100 health is therefore a full hive and a full delivered colony.
- **Impact:** winter loss is cosmetic for pollination credit - a colony that
  barely survived can fulfil a contract and count as one hive per acre - and
  `pollinationFactor` (bees.ts:688-713) overstates coverage.
- **Fix:** weight hive credit by `min(1, population / starting_population)` (or
  a published minimum-viable fraction) in `effectiveHives` and in contract
  delivery, so a collapsed colony cannot deliver a hive.

#### N6. Requeening suppresses nectar flow for the 25-day recovery window

- **Evidence:** nectar flow is gated on `queenStatus === 'queenright'`
  (bees.ts:1294-1304). `manage_bees action=requeen` sets
  `queenStatus: 'recovering'` for `requeening_recovery_days` = 25
  (registry-livestock-bees-actions.ts:925-946; apiary.json:26), and the tick
  only flips back at `requeenUntilTick` (bees.ts:1146-1153). The action reports
  `recoveryDays` but not the production blackout
  (registry-livestock-bees-actions.ts:967-973).
- **Impact:** an agent requeens a queenless colony and silently loses 25 days
  of nectar while the colony still consumes winter ration; the trade-off is
  invisible in the action result and the observation only shows
  `queenStatus: recovering`.
- **Fix:** allow nectar flow for `recovering` (a queen is present) or publish
  `nectarSuppressedUntilTick` in the action result and observation so the cost
  is explicit. Separate "queen introduced" from "mating/acceptance".

#### N7. The winter-loss roll ignores colony health and population

- **Evidence:** `src/farmbench/engine/calibrated-livestock.ts#winterLossFraction`
  takes only `feedDeficitKg`, `rationKg`, `miteLevel` and `queenStatus`
  (calibrated-livestock.ts:584-601), and the day-365 draw passes exactly those
  (bees.ts:1595-1621). `healthPct` and `population` are never read.
- **Impact:** a 1%-health, 100-bee colony has the same survival chance as a
  100%-health, 20,000-bee colony. Neglect is under-punished and "spring colony
  strength" is not actually selected by the roll.
- **Fix:** add a bounded strength term (e.g.
  `+ 0.1 * (1 - health/100) + 0.1 * (1 - min(1, population/starting_population))`)
  or refuse to roll a colony below a minimum viable population. Add a test with
  equal feed/mite/queen and different health/population.

### Low

#### Prior M1 - Calibrated survivor helper is advisory while `lat.md` calls it the settlement authority (carried, downgraded from Medium)

- **Evidence:** `apiaryWinterSurvivors` (calibrated-livestock.ts:536-543) has a
  single caller, the notice text (bees.ts:1594, 1651); removals come from
  `winterLossFraction` (bees.ts:1596-1621). `lat.md/environmental-systems.md`:55
  says "Apiary settlement applies calibrated winter loss from
  `apiaryWinterSurvivors`". The notice itself says "advisory, removals are
  per-colony rolls".
- **Impact:** a design-doc reader can over-trust the expected survivor count.
  There is no behavioural consequence, hence Low rather than the previous
  Medium.
- **Fix:** correct the `lat.md` sentence to name `winterLossFraction` as the
  settlement authority and `apiaryWinterSurvivors` as the advisory
  expectation, or publish both numbers in a season manifest.

#### Prior M2 - Next queen checkpoint is not exposed (carried, downgraded from Medium)

- **Evidence:** the checkpoint days are a local array `[30, 120, 240]`
  (bees.ts:1154-1176). No `nextQueenCheckDay` exists in `ApiaryObservation`
  (observe.ts:1661-1728) or `get_apiary_quality` (foundation.ts:839-898).
  `requeenUntilTick` is returned by the requeen action
  (registry-livestock-bees-actions.ts:925-973) and appears in the raw entry
  spread of `manage_bees inspect` (registry-livestock-bees.ts:186-199), but not
  in the curated readouts.
- **Impact:** the agent cannot plan a queen purchase before a checkpoint or
  see the recovery end in the main readouts; a queenless alert still fires on
  failure, so it is a convenience gap rather than a blocker - hence Low.
- **Fix:** export `QUEEN_CHECKPOINT_DAYS` and publish `nextQueenCheckDay` plus
  `requeenUntilTick` / `recoveryDaysRemaining` in `ApiaryObservation` and
  `get_apiary_quality`.

#### Prior L2 - Expected winter loss is not projected; `miteDynamics` is a stub with disagreeing thresholds (partially resolved)

- **Evidence:** `winterLossFraction` is only called at the day-365 draw
  (bees.ts:1596); neither readout publishes an `expectedWinterLossPct` or its
  terms. `predictedThresholdDay` is hardcoded `null` in both the observation
  (observe-views.ts:4465) and the quality tool (foundation.ts:878).
  `treatmentWindowOpen` uses `WINTER_RISK_MITE_THRESHOLD` (0.25) in the
  observation (observe-views.ts:4466-4469) but a literal `0.3` in
  `get_apiary_quality` (foundation.ts:879-882), while the health-damage gate is
  0.5 (`MITE_HEALTH_DEBIT_THRESHOLD`). The partial improvement is that a
  mite-aware `winterRisk` band and `varroaSeasonFactor` now exist.
- **Impact:** the agent sees mite load and a coarse band but no projected loss
  or threshold date, and two surfaces disagree about whether the treatment
  window is open.
- **Fix:** compute `expectedWinterLossPct` per colony from `winterLossFraction`
  with its feed/mite/queen terms; compute `predictedThresholdDay` from
  `varroaSeasonFactor` (or delete the field); use one shared threshold constant
  in both readouts.

#### N8. `winterLossFraction` can never reach the calibrated band floor

- **Evidence:** the base is the band midpoint,
  `(min + max) / 2 / 100` = 0.30 (calibrated-livestock.ts:590-591), and every
  modifier is non-negative (calibrated-livestock.ts:592-599). The comment above
  it says a full-ration, treated, queenright colony sits at "the band floor"
  (calibrated-livestock.ts:579-583), and `CALIBRATED_APIARY.winterLossPct.min`
  is 25 (calibrated-livestock.ts:513). The apiary test only asserts that the
  minimum constant is 25 (tests/unit/engine/bees-w7-environmental.test.ts:122).
- **Impact:** the best possible overwinter loss is 30%, so the calibrated 25%
  floor is inert and the band is effectively 30-90%.
- **Fix:** start from `min/100` and let the modifiers climb toward the max (or
  interpolate within the band), update the comment, and add a test asserting
  `winterLossFraction({}) === 0.25`.

#### N9. Dead colonies persist, count in the winter-loss denominator, and `springSurvivors <= 0` is unreachable

- **Evidence:** the apiary map returns every entry, including population-0
  colonies (bees.ts:1134-1558); `beforeCount = apiary.length` (bees.ts:1593);
  the survivors filter can keep a dead entry (bees.ts:1607-1621); and
  `springSurvivors = survivors.length` (bees.ts:1640). `deriveWinterRisk`'s
  term `springSurvivors !== undefined && springSurvivors <= 0`
  (bees.ts:346-349) can never fire because the field is only written when at
  least one survivor exists. The only removals are winter loss and explicit
  `dispose_colony` / `sell_hive` (bees.ts:2076-2236) - so if the prompt's
  "nightly removal loop" means automatic dead-colony cleanup, it is not
  present; winter loss itself does run on the Night tick.
- **Impact:** dead colonies occupy the 30-colony cap and the winter
  denominator, can be counted as spring survivors, and the survivors risk term
  is dead code.
- **Fix:** remove or flag zero-population colonies on the Night tick (or
  exclude them from `beforeCount` and the survivor count), set
  `springSurvivors` only for live colonies, and either make the survivors risk
  term reachable or delete it.

#### N10. Actionable apiary alerts omit the structured `enablingTool`

- **Evidence:** `ApiaryAlert` supports `enablingTool` (bees.ts:831-839), but the
  queenless (bees.ts:914-921), smoke (896-904), siting (905-913), withdrawal
  (933-943), dead-colony (852-861) and low-health (873-880) alerts omit it;
  only water, mite, starvation and split carry it. The queenless alert also does
  not say a requeening queen must be in inventory.
- **Impact:** structured consumers cannot route the action from the alert, and
  the queenless message is incomplete for an agent that has no queen lot yet.
- **Fix:** add `enablingTool` to each alert (`manage_bees action=requeen`,
  `action=clean_storage`, `action=reposition`, `action=inspect`,
  `action=dispose_colony`, `manage_bees`) and mention the queen inventory
  prerequisite in the queenless message.

#### N11. `manage_bees action=feed` rejects fractional kilograms

- **Evidence:** the feed handler requires `Number.isSafeInteger(quantityKg)`
  (registry-livestock-bees-actions.ts:349-359), while the winter target is
  27.166 kg (calibrated-livestock.ts:545-548) and the per-tick ration is
  fractional (bees.ts:1452-1453). Lot quantity and reserve are plain numbers in
  state, and the handler already prorates `valueCents` by quantity
  (registry-livestock-bees-actions.ts:360-363), so the whole-kilogram rule is a
  tool-level restriction rather than a state constraint.
- **Impact:** an agent cannot feed exactly the 27.17 kg reserve or top up
  0.5 kg; it must over- or under-feed whole kilograms near the winter target.
- **Fix:** accept a finite positive `quantityKg <= lot.quantity`, round only the
  value-cents arithmetic, and keep lot quantities as numbers.

#### N12. Calibrated apiary helpers have no callers, and an efficacy readout is mislabeled

- **Evidence:** `calibratedVarroaEfficacy` (calibrated-livestock.ts:565-572) and
  `calibratedQueenReplacementCents` (calibrated-livestock.ts:575-577) have no
  callers; `surplusHoneyRevenueCentsPerHive` (calibrated-livestock.ts:519-532)
  is imported at bees.ts:6 but never used. The treat output reports the catalog
  immediate efficacy as `calibratedEfficacyPct`
  (registry-livestock-bees-actions.ts:814-817) even though
  `CALIBRATED_APIARY.varroaEfficacyPct` is the 80-95 calibrated band
  (calibrated-livestock.ts:511).
- **Impact:** the calibrated economics are advertised but not wired, and the
  efficacy label overstates what is calibrated (83% immediate is not the
  80-95% band midpoint of 87.5%).
- **Fix:** call the helpers where cost/efficacy/price are resolved (or delete
  them) and label the efficacy fields honestly:
  `calibratedEfficacyPct` from `calibratedVarroaEfficacy()`.

## Checked and working

- The winter ration basis is now one calibrated authority (60 lb / 27.17 kg) in
  the tick, the feed tool and the docs (bees.ts:98-105, 1127-1129;
  registry-livestock-bees-actions.ts:399-406) - prior H1 resolved.
- Day-365 Night winter loss is a real per-colony seeded draw, applied once per
  year-index, with a ledger write-off and accepted-contract cancellation /
  deposit refund (bees.ts:1584-1654, 1890-1904).
- The day-365 and day-60 shortfall assessments subtract health and population
  proportionally and clear the deficit (bees-winter-storage.ts:56-70), and the
  28-tick starvation grace debits health and population while feed is empty
  (bees-winter-storage.ts:72-88).
- Queen failure runs at three checkpoints with the annual probability converted
  correctly, requeening recovers a queenless colony with a bounded window and a
  population cap, and the invariant pairs `recovering` with `requeenUntilTick`
  (bees.ts:1146-1176, 1399-1413; registry-livestock-bees-actions.ts:842-975).
- Varroa growth is season-shaped and suppressed inside a treatment window, mite
  load above the damage gate debits health, and mite load is an explicit
  winter-loss term (bees.ts:1305-1320, 1414-1448; calibrated-livestock.ts:597).
- Bee supplies (`sugar-syrup`, `mite-treatment`, `requeening`, `colony-split`)
  are catalog products with a supplier and are orderable through `order_input`;
  the consuming actions validate the matching inventory lot unit.
- Survivors persist into spring and drive nectar flow, split readiness and
  pollination-contract settlement; apiary value is part of NAV
  (bees.ts:1637-1641, 1712-1736; scoring.ts:805-808).

