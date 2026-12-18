# Stage 2 - Fly pressure

Static re-audit; no runtime probe was run.

## What works (source-verified)

- `isFlySeason(tMaxC)` opens at `FLY_SEASON_MIN_TEMP_C` (27 C) and
  `flyWindowId(yearIndex, tMaxC)` keys the season window (`FLY-<year>-summer`
  or `-off`). The hazard is weather-driven and hot-month-only
  (`src/farmbench/engine/livestock-husbandry.ts`, lines 818-838).
- `programmePenalties` charges a species welfare-band health penalty plus
  mortality when a managed programme is in fly season without a matching or
  fresh fly-control stamp: sheep `0.4` health/day and `0.001` mortality, shorn
  sheep `0.15` and zero mortality, other ruminants `0.2`/`0.0004`
  (`livestock-husbandry.ts`, lines 873-892; `WELFARE_SPECIES_BANDS`, lines
  729-759).
- Fly control is a real paid action: `manage_livestock action=fly_control`
  charges `max(500, head * 50)` cents, posts the ledger and stamps
  `flyControlWindowId` + `flyControlDay` (`registry-livestock-parasites.ts`,
  lines 251-311).
- A herd with no parasite programme at all still takes fly-strike pressure in
  fly season through the unmanaged branch (`livestock-husbandry.ts`, lines
  241-244 and 415-440).
- Shorn sheep pay the reduced fly penalty (`shornSheep:
  shearReliefActive(...)`, lines 409-410 and 432).

## Gaps for an agent

- **A footbath-only or housing-check-only programme suppresses fly-strike.**
  The unmanaged branch runs only when `programme === undefined` (line 415),
  while `programmeActive` is false for a programme holding only footbath or
  housing-check fields (lines 374-381). The result is no fly penalty from
  either branch, and the fly warning notice disappears too (High; H1).
- **The 90-day window is mostly decorative in-season.** The penalty requires
  both `flyWindowId !== currentFlyWindowId` and `!flyControlFresh` (lines
  878-883). Once control is applied in a summer, the window id matches for the
  rest of that summer, so the 90-day freshness expiry never re-arms a penalty
  inside the same season even though the tool reports `validThroughDay`
  (`registry-livestock-parasites.ts`, line 307).
- **No renewal or expiry alert.** Nothing in `observe-alerts.ts` names
  `fly_control`; the only pre-penalty hint is the unmanaged notice
  `'fly season with no parasite programme: call manage_livestock
  action=fly_control'`, which carries no `enablingTool` (lines 436-439).
- **Hygiene pest pressure does not enter the fly band.** `pestCount` feeds only
  the disease-introduction multiplier (`predation.ts#predationIntroductionMultiplier`,
  lines 1053-1073), never `programmePenalties`.
- The `flyRiskBand` readout is year-blind (see stage 1 / M3).

## Verdict

**Functional for managed herds, with a suppression hole.** The fly hazard is
real, weather-driven and priced; the cheapest footbath record (or a free
housing check) switches it off.
