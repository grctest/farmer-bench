# Stage 1 - Orientation

Static re-audit; no runtime probe was run.

## What works (source-verified)

- Daily weather carries `tMaxC` and `precipMm`; `weatherForRunDay` delegates to
  the single regime-aware `weatherForStateRead`, so the hot/wet signal the
  husbandry tick sees is the same published forecast
  (`src/farmbench/engine/weather.ts#weatherForRunDay`,
  `#weatherForStateRead`; `lat.md/weather.md#Daily weather`).
- `get_herd_status` publishes health, condition, `bcsTrend`, welfare, withdrawal,
  care and ration status (`src/farmbench/tools/registry/foundation.ts`, lines
  380-580, `bcsTrend` at line 491).
- `get_welfare_report` now reports `bcsTrend` per herd when the herd is tracked
  (`src/farmbench/tools/registry/animal-care.ts`, lines 899-901).
- The standard observation carries a `flyRiskBand` (`off` / `managed` /
  `high`) per herd (`src/farmbench/engine/observe-views.ts`, lines 4305-4317)
  and, for sheep, wool `daysSinceShear`/`clipTakenThisYear` from the herd
  decision projection (`observe-alerts.ts`, lines 4263-4274; fanned in at
  `observe.ts`, line 4446).
- `manage_livestock action=programme_status` returns FEC age, EPG, drench
  product, footbath rotation, last footbath, fly window id/day and housing-check
  age (`src/farmbench/tools/livestock/registry-livestock-parasites.ts`, lines
  336-374).
- `get_herd_health_status` publishes scheduled tasks, due work and coverage
  (`src/farmbench/tools/registry/herd-health.ts`, lines 134-165).

## Gaps for an agent

- **The fly readout is wrong after year 0.** `flyRiskBand` compares
  `clock.day` (1..365) with `parasiteProgramme.flyControlDay` (an absolute
  `yearIndex * 365 + day` ordinal), so from year 1 onward the difference is
  negative and every herd reads `high` even after paying for control
  (Medium; see `findings-and-fixes.md` M3).
- **No lameness readout exists.** `lamenessScoreForHerd` is called only inside
  the Night discipline; neither `get_herd_status`, `get_welfare_report`,
  `programme_status` nor the observation publishes the 0..3 score or the
  cull threshold (`livestock-husbandry.ts`, lines 2106-2128).
- **The only fly/footbath status readout is undiscoverable.** The
  `manage_livestock` description never mentions `footbath`, `fly_control`,
  `drench`, `fec_test`, `housing_check` or `programme_status`, and
  `programme_status` returns `flyControlDay` as an absolute ordinal while its
  sibling fields are relative day ages (Medium; M5).
- **No alert before fly/lameness penalties.** `observe-alerts.ts` has heat
  windows for layers/feedlots but no fly-window or footbath-due alert. The only
  warning is a `HUSBANDRY_DISCIPLINE` notice with no `enablingTool`, and
  `herdDiscipline` caps notices at three (`notices.slice(0, 3)`), so the fly or
  footbath notice can be dropped in a hot, ration-stressed season
  (`livestock-husbandry.ts`, line 607; `livestock-tick.ts`, lines 988-1002).
- Shearing status is `daysSinceShear` plus a clip flag; the 120-day
  `shearReliefActive` window itself is not published.

## Verdict

**Partially exposed.** Weather and raw herd state are visible, but the
fly/lameness decision variables are either absent (lameness score), wrong
(`flyRiskBand`), or buried behind an unadvertised action.
