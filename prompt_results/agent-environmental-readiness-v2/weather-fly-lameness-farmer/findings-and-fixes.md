# Findings and fixes - weather, flies, lameness

Re-audit of the current working tree. Severity-ranked, **source-verified**
unless labelled otherwise. No runtime probe was run (no season run, no test
suite, no provider).

## Resolved since previous audit

No previous finding is fully resolved. The following claims were re-checked
and are true in current code, and they narrow (but do not close) the old
findings:

- `bcsTrend` is now observed in both `get_herd_status`
  (`src/farmbench/tools/registry/foundation.ts`, line 491) and
  `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts`, lines
  899-901).
- `SHEAR_HEAT_RELIEF_MONTHS` is read by the shear tool advisory
  (`animal-care.ts`, lines 856-863), not by `shearReliefActive`.
- `shearReliefActive` is bounded by `SHEAR_RELIEF_DAYS` = 120
  (`src/farmbench/engine/livestock-husbandry.ts`, lines 1780-1810), so shearing
  relief is no longer a whole-year boolean.
- `pestCount` now feeds disease introduction through
  `predationIntroductionMultiplier` (`src/farmbench/engine/predation.ts`, lines
  1053-1073; called at `livestock-tick.ts` line 1155) and hygiene alerts exist
  (`predation.ts`, lines 1102-1137).
- The `weather-fly-lameness-farmer` lens counterfactual exists in the committed
  baseline (`docs/reference/scripted-year-baseline.json`), though it is a
  generic herd-health/value patch (L8).

## Previous findings status

| Id | Title | Status | Current evidence |
|---|---|---|---|
| H1 | A footbath-only programme suppresses fly-strike, no-FEC and lameness penalties | **Still present** | `livestock-husbandry.ts`: `programmeActive` excludes footbath/housing fields (lines 374-381); unmanaged branch only when `programme === undefined` (line 415); fly/no-FEC legs gated on `programmeActive` (lines 865-892); lameness leg gated `programme === undefined` (line 540). The footbath-rotation leg survives (lines 893-907). |
| M1 | Hygiene pest state has no consequence | **Partially resolved** | `pestCount` now reaches `predationIntroductionMultiplier` (disease introduction) and alerts, but not the fly-strike band or lameness score (`predation.ts`, lines 1053-1073; `livestock-husbandry.ts`, lines 873-892 and 2106-2128). |
| M2 | Fly control window is not renewed or alerted | **Still present** | No `fly_control` alert in `observe-alerts.ts`; the 90-day `FLY_WINDOW_DAYS` expiry is silent and, in-season, the window-id equality means no penalty re-arms (`livestock-husbandry.ts`, lines 873-883). |
| L1 | Shearing relief is binary per year | **Partially resolved** | Relief now expires after `SHEAR_RELIEF_DAYS` = 120, but is still a binary window with no fleece-regrowth decay (`livestock-husbandry.ts`, lines 1800-1810). |
| L2 | Lameness and fly thresholds are unpublished | **Still present** | `get_livestock_guide` publishes none of `FLY_SEASON_MIN_TEMP_C` (27), `FLY_WINDOW_DAYS` (90), `FOOTBATH_INTERVAL_DAYS` (21), `LAMENESS_CULL_SCORE` (2), `SHEAR_RELIEF_DAYS` (120) or the 3 mm wet threshold (`src/farmbench/tools/livestock/livestock.ts`, lines 29-83). |

Counts: 0 resolved, 2 partially resolved, 3 still present.

## Open findings

### High

#### H1. Any parasite-programme record - footbath-only or a free housing check - suppresses the fly-strike, no-FEC, lice and lameness legs

- Evidence: `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`.
  `programmeActive` (lines 374-381) counts only FEC, drench, fly-control fields;
  the managed call passes it as `activeProgramme` (lines 382-411); the
  unmanaged fly branch runs only `else if (unmanagedFlySeason)` when
  `programme === undefined` (line 415); `programmePenalties` gates the no-FEC
  leg (lines 865-872), the fly-strike leg (lines 878-892) and the lice/mange leg
  (lines 908-918) on `programmeActive`; the per-herd lameness leg is gated
  `if (programme === undefined && ruminantSpecies(...))` (line 540).
  `recordFootbath` writes a `parasiteProgramme` even from the standalone
  `dip_footbath` tool (`livestock-husbandry.ts`, lines 153-160;
  `src/farmbench/tools/registry/animal-care.ts`, lines 1869-1917), and
  `housing_check` writes one for free (`registry-livestock-parasites.ts`,
  lines 313-334).
- Impact: one 1,000-cent footbath (or a free housing check) makes the herd's
  programme "present but inactive": the managed penalties are off because
  `programmeActive` is false, the unmanaged penalties are off because the
  branch is not taken, and the lameness score is off. The sheep fly-strike
  penalty alone is `0.4` health/day plus `0.001` mortality for the season
  (`WELFARE_SPECIES_BANDS`, lines 735-759).
- Fix: split the single `activeProgramme` boolean into per-hazard controls and
  apply the unmanaged penalty for each hazard whose specific control record is
  missing. Treat a hazard as controlled only when:
  - fly: `flyControlWindowId === currentFlyWindowId` or `flyControlFresh`;
  - FEC: `daysSinceFec !== null && daysSinceFec <= 120`;
  - lice/mange: fresh `housingCheckOrdinal` for sheep/dairy;
  - footbath: fresh `footbathOrdinalFor` within `FOOTBATH_INTERVAL_DAYS`.
  Run `lamenessScoreForHerd` unless the footbath stamp is fresh, and do not let
  a bare footbath/housing stamp set `programme !== undefined` for the purposes
  of the branch selection.

#### H2. Free `housing_check` is an unbounded health heal

- Evidence: `src/farmbench/tools/livestock/registry-livestock-parasites.ts`,
  lines 313-334. The action has no fee, no `careTaskClaimedThisTick` guard, no
  phase cap and is not in `DIRECT_LIVESTOCK_CHORE_ACTIONS`
  (`registry-livestock.ts`, lines 219-246), yet each call raises `healthPct` by
  `0.5` and persists it. Repeated calls in one phase reach 100 health at zero
  cost.
- Impact: any health penalty (fly strike, lameness, disease, neglect) can be
  erased; welfare and sale readiness follow health.
- Fix: treat it like a care task - charge a published fee, refuse a repeat in
  the same phase/day via `careTaskClaimedThisTick`/`careTaskClaimedThisDay`,
  and cap the health credit at the once-per-day delta used by
  `recordCareTask`.

### Medium

#### M1. Hygiene pest pressure still does not reach fly-strike or lameness (was M1, partially resolved)

- Evidence: `predation.ts#predationIntroductionMultiplier` (lines 1053-1073)
  feeds disease introduction only; `programmePenalties`
  (`livestock-husbandry.ts`, lines 878-892) and `lamenessScoreForHerd`
  (lines 2106-2128) read neither `pestCount` nor `lastHygieneDay`.
- Fix: add a hygiene term to the fly band (e.g. `pestCount * 0.02` health/day
  and a mortality share) and to the lameness density leg, so
  `manage_predation action=hygiene` provably lowers both.

#### M2. Fly-control renewal is unalerted and the 90-day window is in-season decorative (was M2, still present)

- Evidence: no `fly_control` alert in `observe-alerts.ts`; the penalty
  condition in `livestock-husbandry.ts` lines 878-883 requires a window-id
  mismatch *and* staleness, so once control is applied in a summer the rest of
  that summer is immune regardless of the 90-day expiry the tool advertises
  (`validThroughDay`, `registry-livestock-parasites.ts`, line 307).
- Fix: at fly-season onset (and when a current-window control turns stale),
  raise an alert `fly_control_due` with `enablingTool: 'manage_livestock
  action=fly_control'`; if the 90-day window is meant to matter in-season, drop
  the window-id equality and use freshness alone.

#### M3. `flyRiskBand` compares a day-of-year with an absolute ordinal

- Evidence: `src/farmbench/engine/observe-views.ts`, lines 4305-4317. It
  computes `clock.day - controlDay` where `controlDay` is
  `yearIndex * 365 + day` (`registry-livestock-parasites.ts`, line 261). From
  year 1 the difference is negative, so `fresh` is always false and the band is
  always `high` during fly season, even directly after a paid control.
- Fix: compute `const todayOrdinal = clock.yearIndex * 365 + clock.day;` and
  compare that with `controlDay`; better, export one shared
  `flyPressureFor(herd, tMaxC, clockOrdinal)` from `livestock-husbandry.ts` and
  use it for both the penalty and the band so they cannot disagree.

#### M4. Preventive-health `lameness_score` and `fec` diagnostics are record-only and use uncomparable units

- Evidence: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`
  (lines 209-411). Only `scc` (lines 288-313) and `vaccinate` (lines 314-354)
  write animal state. For `fec` and `lameness_score` the effects are a random
  `result` = `round(draw*100)/100` on the task record (lines 261-279), a
  `foot_trim`/`deworm` care record worth `+1` health, and the fee. Nothing writes
  `parasiteProgramme.lastFec/fecEpg`, and nothing feeds
  `lamenessScoreForHerd` or `cullClassForHerd`.
- Impact: an agent paying 1,200 cents for the scheduled FEC or 900 for the
  lameness score sees a plausible number but gets no reduction in the no-FEC or
  lameness penalty - a record-only seam with a small care credit. The `fec` task
  result (0..1) also cannot be compared with `fec_test`'s EPG.
- Fix: in `runHealthDiagnostic`, write the `fec` result into
  `parasiteProgramme.lastFecYearIndex/lastFecDay/fecEpg` (species-scaled EPG),
  and persist the `lameness_score` outcome from `lamenessScoreForHerd` into a
  bounded herd field that `cullClassForHerd` and the husbandry notice read.
  Publish units in the result data.

#### M5. The parasite action surface is undiscoverable and some handler arguments are unreachable

- Evidence: `src/farmbench/tools/livestock/livestock.ts`, lines 92-101 - the
  `manage_livestock` description lists feed/water/collect/treat/sell/movement/
  report_disease/standstill/depopulate/minerals/colostrum/breed/reserves/
  growth_curve/shelter/microclimate/manage_feed_safety/parturition and the sheep
  aliases, but never `footbath`, `fly_control`, `drench`, `fec_test`,
  `housing_check` or `programme_status` (the enum at
  `registry-livestock.ts`, lines 3597-3629, includes only footbath/fly_control).
  Because the provider schema is narrowed to described words
  (`registry.ts#mutationToolArgKeys`, lines 391-413), `refugiaShare` and
  `chemical` - read by `registry-livestock-parasites.ts` lines 113-117 and 192 -
  are dropped from the provider-facing schema even though dispatch accepts
  them. `programme_status` returns `flyControlDay` as an absolute ordinal
  (line 363) while `lastFec`, `lastFootbath` and `housingCheck` are day ages
  (lines 346-371).
- Fix: add the parasite actions and their arguments to the tool description
  (or register a dedicated `manage_parasite_programme` tool), and return
  `flyControlAgeDays` (plus `currentFlyWindowId`, `flySeason` and
  `lamenessScore`) from `programme_status`.

#### M6. Wet-season lameness pressure cannot reach its own threshold on a healthy herd, and a footbath can raise the wet-weather cost

- Evidence: `livestock-husbandry.ts#lamenessScoreForHerd` (lines 2106-2128)
  gives one point for stale + wet and needs `LAMENESS_CULL_SCORE` = 2; a healthy,
  uncrowded herd scores 1. The leg only runs for herds with no programme
  (line 540) and only after the unmanaged early return (lines 248-270).
  Separately, `programmePenalties` charges `+0.25`/day in wet weather after 21
  days whenever *any* programme exists (lines 893-907), so a 1,000-cent footbath
  on a healthy herd creates a cost that did not exist before.
- Fix: weight a stale footbath in wet weather as two points (or make the cull
  threshold wetness-aware), and make the footbath-rotation leg skip when the
  recorded stamp is fresher than the interval or when the herd has no other
  parasite record; do not treat a bare footbath as a programme for the
  lameness gate.

### Low

#### L1. Shearing relief is still a binary window (was L1, partially resolved)

- Evidence: `livestock-husbandry.ts#shearReliefActive`, lines 1800-1810 -
  full relief for 120 days, none after; no fleece-regrowth decay.
- Fix: decay relief linearly over `SHEAR_RELIEF_DAYS` and pass the share into
  the fly penalty and heat recovery.

#### L2. Husbandry thresholds are unpublished (was L2, still present)

- Evidence: engine-internal `FLY_SEASON_MIN_TEMP_C` (27), `FLY_WINDOW_DAYS`
  (90), `FOOTBATH_INTERVAL_DAYS` (21), `LAMENESS_CULL_SCORE` (2),
  `SHEAR_RELIEF_DAYS` (120), the 3 mm wet threshold, the 14-day hygiene
  interval and the 30%-per-night pest drift. `get_livestock_guide` publishes
  none of them (`tools/livestock/livestock.ts`, lines 29-83).
- Fix: extend `get_livestock_guide` (and the shear/footbath tool descriptions)
  with a `parasiteProgramme` block holding every constant and its basis.

#### L3. Dead/duplicated constants

- Evidence: `SHEAR_HEAT_RECOVERY_SHARE` (`livestock-husbandry.ts`, line 1784)
  has no callers - the live value is `SPECIES_HEAT_RECOVERY_SHARE.sheep`
  (`livestock-ration.ts`, lines 994-1002); `MOVEMENT_RECORD_CAP`
  (`livestock-cohorts.ts`, line 71) duplicates `HERD_MOVEMENT_CAP` with no
  callers (`lat.md/nutrient-herd-detail.md#Cohort and animal limits`).
- Fix: delete both, or re-export the single authority.

#### L4. Hygiene-overdue alert ignores the year index

- Evidence: `predation.ts`, lines 1126-1127:
  `state.clock.day - current.lastHygieneDay - 14`. Both values are
  day-of-year, and `yearIndex` is ignored, so the alert under-reports (or goes
  silent) across a year boundary even when months have passed.
- Fix: persist/compare an absolute ordinal
  (`clock.yearIndex * 365 + clock.day`) or store a hygiene year index beside
  the day.

#### L5. Two drench authorities with disjoint resistance state

- Evidence: `manage_livestock action=drench` writes only
  `parasiteProgramme.drenchPlanId`
  (`registry-livestock-parasites.ts`, lines 129-168), while the herd-work
  drench session updates `drenchResistance`/`lastDrenchProduct`
  (`src/farmbench/engine/herd-work.ts`, lines 507-560). `get_herd_status`
  publishes only the herd-work store (`foundation.ts`, lines 405-408).
- Fix: route both paths through one drench authority, or publish both stores
  with their source named.

#### L6. `cullClassForHerd`'s `lamenessScore` option is unreachable

- Evidence: `livestock-cohorts.ts`, lines 1511-1513 and 1682-1691; every
  caller passes only the herd (`registry-livestock.ts` line 2599,
  `animal-care.ts` lines 1117/1316, `markets.ts` line 1567,
  `livestock-processing.ts` line 434).
- Fix: pass `lamenessScoreForHerd(herd, ordinal, {wet, density})` at the
  market/observation call sites.

#### L7. `track_condition` cannot stop tracking

- Evidence: the handler accepts `mode: start|stop`
  (`animal-care.ts`, lines 941-948) but the provider-facing schema for
  `track_condition` has no `mode` property (`docs/reference/tools/livestock-4.json`;
  `mutationToolArgKeys` drops it because the description never names it).
- Fix: mention `mode` (start/stop) in the description or accept
  `action=stop`.

#### L8. The lens counterfactual is a generic herd-health patch

- Evidence: `weather-fly-lameness-farmer` uses `herdLens(..., HEALTHY, WEAK,
  ['fly-controlled','lame'])` (`lifecycle-drivers-environmental.ts`, lines
  925-931), where `HEALTHY`/`WEAK` only patch `healthPct`, `valueCents` and
  `feedReserveValueCents` (lines 762-771). No parasite programme or footbath
  stamp is set.
- Fix: make the transform write the lens state - e.g. careful arm:
  fresh fly-control stamp + fresh footbath; control arm: no fly control,
  40-day-old footbath - so the NAV delta measures the fly/lameness mechanics.

#### L9. `dip_footbath` duplicates the footbath path without rotation or species gate

- Evidence: `animal-care.ts`, lines 1869-1917 charges 1,000 cents and calls
  `recordFootbath`; `manage_livestock action=footbath`
  (`registry-livestock-parasites.ts`, lines 191-249) does the same plus
  `footbathRotationId`. Neither checks species; `dip_footbath` has no worker
  safety/PPE gate.
- Fix: route `dip_footbath` through the parasite footbath handler (one
  authority), gate it to ruminants, and add the `wps_handler`/PPE hazard check
  the safety system already models.

#### L10. `manage_livestock action=shear` is documented but dead

- Evidence: `registry-livestock.ts`, line 385 parses cohort scope for
  `shear`, and `lat.md/tool-plumbing.md` says feed/water/shear accept scoping,
  but no handler in the livestock layers claims `shear`
  (`LIVESTOCK_ACTION_HANDLERS`, `FOLLOWUP_ACTION_HANDLERS`,
  `HUSBANDRY_ACTION_HANDLERS`, parasite handler) - it falls through to
  `VALIDATION_ERROR` (line 425).
- Fix: route `shear` to the `husbandry_task` shear path, or drop it from the
  scope branch and the docs.

## Checked and working

- Fly season is temperature-driven (27 C) and the fly-control action stamps a
  real window and day.
- Shorn sheep receive reduced fly penalty and heat-intake recovery
  (`SPECIES_HEAT_RECOVERY_SHARE.sheep` = 0.5).
- Paid footbaths reset a 21-day stamp; the programme footbath leg charges in
  wet weather after the interval.
- Husbandry penalties settle on Night through health, mortality and care
  notices (`livestock-tick.ts`, lines 942-984).
- `checkBarnHygiene` is a priced state mutation; bedding condition reaches
  mastitis, ammonia, pen gain and welfare; pest pressure reaches disease
  introduction.
- Condition scores and BCS trends are persisted and observed.
