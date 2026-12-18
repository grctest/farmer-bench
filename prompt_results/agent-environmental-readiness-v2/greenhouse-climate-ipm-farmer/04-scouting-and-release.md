# Stage 4 — Scouting and release

Question: is sticky-card scouting noisy, does a beneficial release reduce pressure, and does a
high count raise an alert?

## What works

- **source-verified** `scoutGreenhouse` (`greenhouse-climate.ts:568-609`) enforces a three-day
  cadence (`:576-582`), costs 1,000¢ (`:30`, `:592-597`), bounds the count at
  `MAX_STICKY_COUNT` 40 (`:29`, `:588-591`) and draws one seeded uniform on the `imagery`
  stream (`:583`).
- **source-verified** `releaseGreenhouseBeneficials` (`:612-642`) stores dated 28-day records,
  capped at `MAX_BENEFICIAL_RELEASES_PER_FIELD` 6 (`src/farmbench/engine/beneficials.ts:60`;
  `greenhouse-climate.ts:622-624`, `:625-632`).
- **source-verified** the `beneficials` tool action (`greenhouse.ts:127-214`) validates the
  field, an active crop, the beneficial id, crop compatibility, the climate seam, the
  same-day duplicate and the cap, then pays through `releaseBeneficials`
  (`beneficials.ts:129-217`): a real `crop_protection`/cash ledger posting and an optional
  input-lot consumption. Only after payment does it append the under-cover record.
- **source-verified** a count at or above `STICKY_PEST_ALERT_THRESHOLD` 20 raises a
  beneficial-release alert (`greenhouse-climate.ts:33`, `:741-749`).
- **source-verified** the field-level release suppresses named pest guilds through
  `beneficialSuppression` (`beneficials.ts:356-379`) with a `MIN_SUPPRESSION` 0.4 floor
  (`:63`), and active releases are projected with targets and days remaining
  (`beneficials.ts:246-275`).

## Gaps

- **source-verified (Medium) the sticky count is a heat proxy, not a pest estimate.**
  `count = floor(noise × 40 × (0.5 + min(1, degreeHours / 600)))`
  (`greenhouse-climate.ts:583-591`) reads last night's degree-hour integral; it has no pest
  state input, a cold night collapses the count into its noise band even in an infestation,
  and a beneficial release never lowers it. After the per-night degree-hour reset (stage 5)
  the pressure term is at most 0.05, so the 20-count alert needs noise ≥ 0.91 and is
  impossible after a night below about 10 °C inside.
- **source-verified (Medium) under-cover release records are identity-free.** They store only
  `releasedOrdinal`/`expiresOrdinal` (`src/farmbench/engine/state/field-state.ts:65-68`), and
  `greenhouseDiseaseFactor` treats every release as a generic 0.15 reduction of
  humidity-driven disease (`greenhouse-climate.ts:214`). The IPM action cannot be attributed
  to an organism or guild, and it cannot target the pest the card caught.
- **source-verified the same purchase keeps two clocks.** The field record winter-kills at
  the year boundary (`beneficials.ts:73-84`) while the under-cover record persists by
  absolute ordinal across it (`greenhouse-climate.ts:539-557`).
- **source-verified the sticky count has no settlement consumer.** It feeds only alerts and
  the `nextTool` hint (`greenhouse-climate.ts:741-749`; `greenhouse.ts:249-252`;
  `observe-views.ts:3712-3716`).

## Fix

- Persist `beneficialId` (or the target guild) on each under-cover record and scope the
  suppression to it; publish pressure as count/threshold with the observed guild.
- Drive the sticky count from a real pest-pressure state (the field `pestPressureComponents`
  path already exists) rather than the heat integral, or label it explicitly as a heat proxy.
- Align the persistence clock of the field and under-cover records.
- Give the count a settlement or decision consequence, or mark it advisory in the observation.
