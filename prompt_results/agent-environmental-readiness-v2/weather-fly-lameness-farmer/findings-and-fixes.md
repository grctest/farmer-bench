# Findings and fixes - weather-driven fly and lameness

Fresh source-only audit. Every finding is source-verified at file/symbol level
in the current tree. No runtime probe, dispatcher probe or live model provider
was run (RULES.md), so no finding claims a runtime outcome. Carried items were
re-checked against current source.

Summary: **1 High, 3 Medium, 3 Low**.

## FL-01 - A footbath-only parasite programme suppresses the fly-strike and lice/mange hazards

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  (`384-450`), `#programmePenalties` (`864-931`);
  `src/farmbench/tools/livestock/registry-livestock-parasites.ts#footbath`
  (`191-245`)
- Why: `dip_footbath` writes a `parasiteProgramme` containing only footbath
  stamps. `herdDiscipline` then sees `programme !== undefined` and never enters
  the unmanaged fly branch, while `programmeActive` is false because it counts
  only FEC/drench/fly-control stamps (`livestock-husbandry.ts:385-391`).
  Inside the managed branch the fly and housing-check blocks are gated on
  `programmeActive`, so one 1,000-cent footbath removes the fly-strike health
  penalty and fly mortality, removes the lice/mange check penalty, and removes
  the "call manage_livestock action=fly_control" notice for the season.
- Exact fix: gate only the relief on programme stamps, not the hazard - run
  the fly and housing-check hazard whenever the control stamp is stale
  (`unmanagedFlySeason || programmeActive`, reading `flyControlDay` /
  `housingCheckOrdinal` directly). Alternatively store the footbath stamp on
  its own seam and do not create a parasite programme from it.
- Regression, positive: a dipped sheep herd with no fly control in a 30 C
  month still receives the fly-strike penalty and mortality, and the
  observation warns with the fly-control enabling tool.
- Regression, negative: a herd with fresh fly control and a fresh footbath
  pays neither penalty; dry-weather footbath math is unchanged.

## FL-02 - Barn hygiene never reaches lameness or husbandry penalties

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/predation.ts#checkBarnHygiene` (`789-824`);
  `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd`
  (`2136-2170`), `#herdDiscipline` (`173-620`)
- Why: hygiene rounds mutate only the predation seam
  (`beddingConditionPct`, `pestCount`), which feeds predation risk and disease
  introduction. The lameness score and husbandry penalties never read that
  seam, so keeping barn hygiene high does not limit the fly/lameness penalties
  the lens is about.
- Exact fix: pass `herd.predation?.beddingConditionPct` and `pestCount` into
  `lamenessScoreForHerd` (for example +1 when bedding < 60 or pests >= 5) and
  into `herdDiscipline` as a small health-penalty term; keep the existing
  predation uses.
- Regression, positive: with low bedding condition the lameness score rises
  and the discipline health penalty applies; a hygiene round drops both.
- Regression, negative: a herd without a predation seam keeps its exact legacy
  lameness score and hash.

## FL-03 - `flyRiskBand` mixes day-of-year with an absolute day stamp

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-views.ts` (`3676-3683`); compare
  `src/farmbench/engine/livestock-husbandry.ts:884-888`; stamp written at
  `src/farmbench/tools/livestock/registry-livestock-parasites.ts:261`
- Why: `flyControlDay` is an absolute ordinal (`yearIndex * 365 + day`), while
  the observation tests `clock.day - controlDay`. In year 0 that works by
  accident; in year 1+ the difference is negative (or off by 365), so a fresh
  fly control is reported as `high` risk instead of `managed`. The engine
  penalty uses `clockOrdinal` consistently and is not affected - only the
  observation lies.
- Exact fix: use `state.clock.yearIndex * 365 + state.clock.day - controlDay`
  in the observation, matching `herdDiscipline` (or reuse `flyWindowId`).
- Regression, positive: applying fly control on day 10 of year 2 shows
  `flyRiskBand: 'managed'` for the window.
- Regression, negative: an expired control still shows `high`, and year-0
  behavior is unchanged.

## FL-07 - Shear relief is a flat 120 days, ignoring the published relief months

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive`
  (`1811-1824`), `#SHEAR_RELIEF_DAYS` (`1790-1791`),
  `#SHEAR_HEAT_RELIEF_MONTHS` (`1789`); `src/farmbench/tools/registry/animal-care.ts`
  (`838-844`)
- Why: the engine grants heat and fly relief for a flat 120 days from the
  shear date regardless of season; `SHEAR_HEAT_RELIEF_MONTHS` is read only for
  the tool's advisory `heatRelief` boolean, so the published months and the
  engine behavior can disagree (a cold-month shear still suppresses fly
  mortality 120 days later).
- Exact fix: make the relief predicate season-aware (relief only while inside
  the relief months, or scale by months remaining) and publish
  `shearReliefDaysRemaining`.
- Regression, positive: a shear outside the relief months does not suppress
  fly mortality.
- Regression, negative: a summer shear keeps its current relief.

## FL-04 - "Wet month" is a single wet day

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-husbandry.ts` (`418`, `440`),
  `#programmePenalties` (`904-918`)
- Why: `wetMonth` is `weather.precipMm > 3` for the current day only. One dry
  day inside a wet spell removes the footbath penalty, and one wet day in a dry
  month adds it; there is no monthly or trailing-window accumulation.
- Exact fix: derive wetness from a trailing 7/30-day precipitation window
  persisted on the herd/climate state (or from humidity and soil moisture) and
  publish the window in the observation.
- Regression, positive: a wet 7-day window keeps the footbath rotation
  requirement active across an intervening dry day.
- Regression, negative: a single 4 mm day in an otherwise dry month no longer
  triggers the wet penalty.

## FL-05 - `SHEAR_HEAT_RECOVERY_SHARE` is a dead published constant

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-husbandry.ts` (`1795`);
  `src/farmbench/engine/livestock-ration.ts#heatRecoveryShareFor`
  (`873-875`), `#heatFactorForHerd` (`1040-1047`)
- Why: the recovery share actually used is the species table in the ration
  module; the husbandry constant (0.5) has no reader anywhere in `src/`, so
  anyone quoting it reports a relief different from the engine.
- Exact fix: delete the dead constant, or make `heatRecoveryShareFor` read it
  for sheep so one published number drives the behavior.
- Regression, positive: a grep for the constant finds a live caller and the
  sheep relief equals the published value.
- Regression, negative: other species' recovery shares are unchanged.

## FL-06 - Orientation lacks footbath/shear ages and a next-action tool

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-views.ts` (`3676-3683`)
- Why: the herd observation publishes only the fly band; footbath age, days
  since shear and the enabling tool are absent, so the agent cannot see the
  penalty clock before it lands.
- Exact fix: add `footbathAgeDays`, `shearReliefDaysRemaining`, `lamenessScore`
  and `enablingTool` to the herd block, sourced from `footbathOrdinalFor` and
  `shearReliefActive`.
- Regression, positive: the observation names `manage_livestock
  action:footbath` when the footbath is stale in the wet.
- Regression, negative: herds with no programme return no extra fields and
  keep their hash.

## Prior-run reconciliation

The earlier run's six findings were re-checked against current source: FL-01 to
FL-06 all still reproduce. `SHEAR_HEAT_RELIEF_MONTHS` is now read, but only for
the shear tool's advisory label (`animal-care.ts:840`), not by
`shearReliefActive` - hence FL-07 is added. `bcsTrend` is observed through
`get_welfare_report`/`get_herd_status`, and the husbandry counterfactual exists
as a static `herdLens`, which does not change FL-02 or the profit verdict.
