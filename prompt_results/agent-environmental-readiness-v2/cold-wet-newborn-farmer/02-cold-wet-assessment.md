# Stage 2 - Cold-wet assessment

Re-audit: static source read, no runtime probe.

## What works (source-verified)

- `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`
  (lines 1284-1339) turns shelter, bedding, temperature and rain into an
  exposure 0..1: shelter factor (barn 0, shelter 0.25, windbreak 0.55, open 1)
  x wet-bedding factor (dry 0.4, wet 1) x cold factor (>=10 C 0, >=0 C 0.4,
  >=-10 C 0.7, else 1) x rain factor (0 mm 0.3, <5 mm 0.6, else 1). Below 0.1
  it returns `SHELTER_OK`; otherwise `COLD_WET_RISK` with a health penalty, an
  output multiplier and a newborn loss share capped at 0.3.
- The Night pass calls it from `herdDiscipline`
  (`src/farmbench/engine/livestock-husbandry.ts` lines 555-582) and applies the
  health penalty, gain/yield multipliers and the newborn head loss
  (`src/farmbench/engine/livestock-tick.ts` lines 946-948, 985-987).
- Read paths also call it: the newborn alert
  (`src/farmbench/engine/observe-alerts.ts` lines 1792-1804), the herd
  observation (`src/farmbench/engine/observe-views.ts` lines 4213-4232) and
  `get_herd_status` (`src/farmbench/tools/registry/foundation.ts` lines
  644-657).
- Dry bedding plus a barn beats open plus wet at the same temperature; with
  `tMin >= 10` C the cold factor is zero, so warm rain alone is not a newborn
  risk - the intended differentiation.

## Gaps for an agent

- **The loss cohort is not the newborn cohort.** The head loss is charged to
  `newbornHeadFor(herd)` (`livestock-husbandry.ts` lines 139-150, 573-579),
  which prefers a non-decrementing `herd.newbornHead` (deleted after 3 days)
  and then a year-scoped `colostrum.newborns` that is never decremented by
  death; the proper `colostrumStatus.windowOpen` authority exists
  (`src/farmbench/engine/livestock-nutrition.ts` lines 381-419) but is not
  used here. On a calving night the new litter is not yet in `herd`, so a
  cold-wet loss can remove an adult instead (High - N1).
- The newborn flag in settlement is effectively ~3 days (`newbornHead` life,
  `livestock-tick.ts` lines 1838-1847), while the doc comment says "week one",
  and the alert keeps firing as long as the colostrum counter is non-zero.
- The alert and observation still compute bedding age from `clock.day` instead
  of the absolute ordinal, and the alert uses a 2-day window against
  settlement's 7 (High - H1).
- Missing weather silently reads as mild (`tMinC` defaults to 10, `precipMm`
  to 0, `livestock-ration.ts` lines 1298-1303) - a fail-open default (Low -
  N10).

## Verdict

**Functionally live, wrongly targeted.** Cold-wet conditions are detected and
settle real health/output/head consequences, but the head count they are charged
against is stale and can be the whole adult herd.
