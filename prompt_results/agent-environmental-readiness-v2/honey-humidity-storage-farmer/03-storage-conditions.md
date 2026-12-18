# Stage 3 - Storage conditions

## What works (source-verified)

- `dryStorageSuitability` (`apiary-quality.ts`, 288-343) validates inputs and
  grades loss from warmth above 30 C (311-314), humidity above 65% (315-318)
  and moisture above 18.6% (319-322), scaled by `sqrt(days)` and capped at 60%
  (323), projecting `gradeAfterDays` and a `keepable` flag (324-342).
- `apiaryStorageQuality` (389-443) combines the suitability projection with
  `honeyGrade` over moisture, purity, smoke taint and crystallization, and
  returns grade, loss, price multiplier, crystallized flag and issues.
- Night settlement (`bees-winter-storage.ts#settleApiaryWinterAndStorage`,
  107-131) advances the per-colony climate with `advanceHoneyStorage` from real
  ambient weather and writes back temp/humidity/days (bees.ts, 1541-1548).
- `manage_bees action=storage|dry_storage` is routed
  (`registry-livestock-bees.ts`, 260-261). Since remediation it reads persisted
  colony fields, ignores and echoes caller climate keys, performs no apiary
  write, and returns `revaluedLots: 0`
  (`registry-livestock-bees-storage.ts#manageBeesStorage`, 14-110). Previous
  H1 and M2 are resolved.
- The anti-caller posture is right: a caller label cannot overwrite the
  persisted moisture/purity.

## Gaps for an agent

- **The storage clock is a calendar counter.** `storageDays` increments every
  Night from day 1 and is never reset at harvest or when the hive is empty, so
  loss (`days ** 0.5`) and the 90-day crystallization step apply to honey that
  did not exist yet (N3, High).
- **The first-Night defaults for moisture and purity are frozen as lot
  quality.** Purity 80 from a non-bloom day caps every later grade at B
  (N4, High).
- **The agent cannot choose the storage climate.** Climate is entirely derived
  from ambient weather; there is no insulation, sealing, ventilation or cooling
  control, only booked capacity and smoke cleaning (previous L2, still present).
- **Post-harvest storage is inert.** Extracted lots are never aged; the Night
  pass only updates colony entries (N15).
- Readout defaults disagree: the alert and quality detail assume 20 C while the
  action and settlement assume 15 C (N7).
- The suitability projection hardcodes 92% purity, so `gradeAfterDays` can
  contradict `storedGrade` in one response (N18).
- The husbandry catalog's storage ceilings (30 C / 65%) are never read and the
  crystallization rule is a hard step (N11, previous L1).

## Verdict

**The model is live and consequential on the hive, but not controllable and not
per-lot.** Two High distortions (calendar clock, frozen defaults) mean the grade
an agent sees is only loosely connected to how it actually stored the honey.
