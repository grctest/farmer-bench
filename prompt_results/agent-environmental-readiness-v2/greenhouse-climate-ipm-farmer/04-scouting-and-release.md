# Stage 4 — Scouting and release

Question: is sticky-card scouting noisy, does a beneficial release reduce pressure, and does a high count raise an alert?

## What works

- **source-verified** sticky-card counts are bounded at `MAX_STICKY_COUNT` (40), a scout costs `GREENHOUSE_SCOUT_COST_CENTS` (1,000), and `STICKY_PEST_ALERT_THRESHOLD` (20) raises the beneficial-release alert; the count is drawn with seeded noise on the advice stream (per lat.md `precision-agronomy#Pest pressure` scouting noise model).
- **source-verified** a beneficial release stores a record with `GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS` (28) and the active count feeds `greenhouseDiseaseFactor`, lowering pressure; `activeGreenhouseBeneficialReleases(climate, clock)` prunes expired records each Night.
- **source-verified** the alert and the release share the climate seam, so a release is a real state change, not a notice.

## Gaps

- The alert threshold is a raw sticky count, not a pressure relative to the crop's tolerance; the count is capped at 40 so a severe infestation reads the same as a moderate one.
- The release lowers disease pressure but does not target a specific pest guild (unlike the field `releaseBeneficials` profile system).

## Fix

- Store the pest guild on the sticky-card reading and scope the release's suppression to it; publish the pressure (count / threshold) rather than the raw count.
