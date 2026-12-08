# Bloom-calendar farmer - enhanced audit

Scope: re-verified the original bloom-calendar audit (wildflower windows and crop bloom -> placement bonus -> nectar flow -> mowing blackout -> harvest/grade) against current `src/farmbench`, using the prompt's seven-stage checklist. Runtime was not re-probed; fixed setup for a future probe: seed 42, current ruleset, "standard diversified farm", 365 days.

Original verdict: **Partially functional**. Enhanced verdict: **Partially functional** (unchanged).

Counts: confirmed 5, corrected 0, invalidated 0, new 2.

Top 3 issues in this area:

1. **F33-02 (Medium)** - the nectar blackout is stamped only by forage/pasture cuts (`forage.ts:548-549`, `field-work.ts:1642-1643`); harvesting or mowing a blooming cash crop never writes `lastForageCutDay`, so the colony keeps the bloom bonus after the nectar source is gone.
2. **F33-01 (Medium)** - `apiaryBloomActive` and the observation convert month/day with flat 30-day months (`bees.ts:678-687`, `observe-views.ts:2820-2831`) against a true day-of-year clock, so window edges drift by 1-3 days (early) as the year progresses.
3. **F33-04 (Low)** - colonies without a field seam bypass both the wildflower gap factor and the field bloom bonus (`bees.ts:1165-1191`), so unplaced hives behave differently from placed ones on the same calendar.
