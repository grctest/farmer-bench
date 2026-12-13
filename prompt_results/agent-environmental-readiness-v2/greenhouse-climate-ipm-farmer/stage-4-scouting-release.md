# Stage 4 - Scouting and release

Is sticky-card scouting noisy, does a beneficial release reduce pressure, and does a high count
raise an alert?

## Public surface

- `manage_greenhouse action=scout` -> `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse`
- `manage_greenhouse action=beneficials` ->
  `src/farmbench/engine/beneficials.ts#releaseBeneficials` +
  `src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials`
- `release_beneficials` (field-level tool) -> `src/farmbench/engine/beneficials.ts#releaseBeneficials`
- Alerts: `greenhouseAlerts`, observation tail.

## What the design docs promise

`lat.md/crops.md#Greenhouse climate and IPM` and `lat.md/precision-agronomy.md#Beneficial
insects`: scouting produces noisy sticky-card counts rather than hidden pressure; counts are
bounded at 40 and cost 1,000 cents; a count of 20 raises a beneficial-release alert; releases
are paid, bounded records that suppress named pest guilds and expire; the release tool
validates the protected crop, climate seam, duplicate action and capacity before payment.

## Source trace

- `scoutGreenhouse` requires 3 days since the last scout, draws `uniform(seed, 'imagery',
  day, 'sticky:<field>', 0)` and returns `floor(noise × 40 × (0.5 + pressure))` capped at 40,
  with `pressure = clamp(degreeHours / 600, 0, 1)`. It charges 1,000 cents through
  `chargeGreenhouseEnergy` and stamps `lastScout*`.
- `greenhouseAlerts` raises the sticky alert at `STICKY_PEST_ALERT_THRESHOLD` (20) with
  `enablingTool: 'manage_greenhouse action=beneficials'`.
- The `beneficials` action checks the field and stand, the beneficial id, crop compatibility
  (`beneficialTargetsCrop`), that the climate seam exists, a same-day duplicate
  (`beneficialReleasedToday`), and the active-release cap (6). It then calls
  `releaseBeneficials` (charges `field.acres × costCentsPerAcre`, consumes an input lot if
  present, records a `BeneficialRelease` with `untilDay = min(365, day + persistenceDays)`)
  and `releaseGreenhouseBeneficials` (appends a dated 28-day record to the climate).
- Suppression: `greenhouseDiseaseFactor` subtracts `min(0.5, releases × 0.15)`; the field
  release also feeds `beneficialFieldFactor` in the agronomy pest quality.

## What works

- Sticky counts are noisy (seeded uniform), bounded and never reveal hidden pressure.
- A release is a real paid record that reduces mould pressure and, through
  `beneficialFieldFactor`, pest damage for its target guild; it expires.
- The high-count alert fires with an enabling tool, and incompatible beneficials are refused
  before any charge.

## What is broken or missing for an AI agent

1. **Release is priced on the whole field, not the protected acres (Medium).**
   `releaseBeneficials` charges `field.acres × costCentsPerAcre` (a 40-acre field at 2,600
   cents/acre costs 104,000 cents) although the protected structure covers 1 acre
   (`protectedCoverAcres`). The greenhouse IPM loop is therefore priced like an open-field
   release.
2. **Two persistence clocks for one release (Medium).** The field record expires at
   `min(365, day + persistenceDays)` (and is winter-killed at the year boundary because it has
   no year index), while the greenhouse climate record persists 28 days by ordinal. The same
   release suppresses pests for one duration and mould for another, and a late-year release is
   truncated.
3. **Scouting is free when cash is short (Low).** `scoutGreenhouse` still returns `ok` and
   updates the count when `chargeGreenhouseEnergy` cannot post (cost reported 0).
4. **Scouting shares the `imagery` stream (Low).** Not a dedicated greenhouse stream; draws
   stay isolated per key but the domain is mislabelled in `RNG_STREAMS`.
5. **Sticky pressure is heat, not pests (Low).** The count is derived from accumulated
   degree-hours, not pest pressure, so it cannot distinguish a pest outbreak from a warm
   season (and saturates with the degree-hour bug).

## How to fix

- Charge releases on `protectedCoverAcres(field)` (or the structure's covered acres) for the
  greenhouse path.
- Use one persistence authority: derive the field release's expiry from the same ordinal
  window or store a year index so a release can span the year boundary.
- Refuse or defer scouting when the fee cannot be paid.
- Add a `greenhouse` stream to `RNG_STREAMS` for the sticky draw.
- Base the sticky count on the field's pest pressure (or sticky count of actual guild
  pressure) rather than degree-hours alone.
