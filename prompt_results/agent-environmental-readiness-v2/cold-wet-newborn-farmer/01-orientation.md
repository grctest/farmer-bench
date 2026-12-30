# 1. Orientation

Scope: rain and cold forecast, young-stock counts, bedding status and
brooder/creep inventory — does the agent see exposure versus protection before
losses land?

## What works

- **Weather and forecast are published.** `get_observation` returns a `weather`
  block with today's `tMinC`, `tMaxC`, `precipMm`, `windMs`,
  `relativeHumidityPct`, `isWetDay` and `pWetTomorrow`, plus a bounded
  `forecastOutlook` of `tMinC`/`tMaxC`/`precipMm` p10/p50/p90 bands
  (`src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts`).
  A dispatcher probe on `--seed 1` returned `forecastOutlook` with 3 days and
  `tMinC`/`precipMm` bands, so a cautious agent can plan bedding and cover
  before a cold-wet night (runtime-probed).
- **Young-stock and exposure flags exist.** `get_observation` publishes per-herd
  `newbornHead`/`newbornCare` (`cohortHead`, `beddingAgeDays`, `beddingDry`,
  `shelterKind`, `conditionTrendFalling`) and a top-level `coldWetRisk`;
  `get_herd_status` publishes a `newborn` block (`head`, `daysSinceBirth`,
  `beddingDry`, `coldWetRisk`) and `thermal.coldDanger` from windchill
  (source-verified; `src/farmbench/tools/registry/foundation.ts`).
- **Protection controls are exposed.** `manage_livestock` advertises
  `shelter (shelterKind: open/windbreak/shelter/barn)` and
  `microclimate (brooderTempC, creepZoneWarmed, predatorProofed, airflowHours)`;
  `husbandry_task` advertises `bedding`; `perform_species_chore` advertises
  `check_brooder`; `get_herd_guide` and `get_livestock_guide` are the
  orientation reads. Dispatcher probes on `--seed 1` accepted all of these
  (runtime-probed). Pricing is visible in the result (`shelterKind` 60,000c for a
  barn, `brooderTempC` 3,000c, `creepZoneWarmed` 2,000c).
- **Observation carries an advisory cold-wet alert.** `observe-alerts.ts`
  emits `newborn:cold_wet:<herd>` at high severity with the assessment note and
  `enablingTool: 'manage_livestock'`.

## What is broken or missing for an AI agent

- **Bedding dryness contradicts itself in the same orientation read.** At a
  herd whose bedding was replaced 3 days ago, a dispatcher probe saw the herd
  block report `beddingDry: true`/`beddingStale: false` (7-day tick window,
  `observe-views.ts`) while the `newbornCare` block reported `beddingDry: false`
  (2-day alert window, `observe-alerts.ts`). The agent cannot tell whether its
  bedding is treated as dry.
- **The orientation view ignores the year boundary.** `observe-views.ts`
  computes `clock.day - beddingDay`, so a refresh on day 360 of year 0 read as
  dry (not stale) on day 5 of year 1 — 10 days older than it really is
  (runtime-probed). The tick's own `beddingAgeDays` uses the absolute ordinal, so
  the view and the settlement disagree across New Year.
- **The brooder readout is not the field the microclimate tool writes.**
  `manage_livestock action=microclimate brooderTempC=26` writes top-level
  `herd.brooderTempC`, but the `brooder` block in `get_observation` is emitted
  only from `herd.speciesDetail.brooderTempC` (which requires
  `register_species_detail`). After the microclimate call the probe saw
  `brooder: undefined`; after `register_species_detail` + `check_brooder` it
  appeared (runtime-probed).
- **Creep-zone state has no observation field.** `creepZoneWarmed` is only
  visible through the welfare `facility` component/issues, and that check treats
  `undefined` as adequate (`creepAdequate = !facilityDefaults.creepZoneWarmed ||
  herd.creepZoneWarmed !== false` in `livestock-welfare.ts`). An agent that has
  never set a creep zone sees no warning.
- **`coldWetRisk` is true for mature herds with no newborns.** The assessment
  runs with `newborn: false` and still returns `COLD_WET_RISK` when exposure is
  high; a probe of a 126-day layer herd with `newborn.head: 0` reported
  `coldWetRisk: true` (runtime-probed). The field name reads as "newborns at
  risk" but really means "exposure exists".
- **The alert is gated on `colostrum.newborns` only.** A newly hatched and
  placed broiler/layer cohort has no `colostrum` record, so it never gets the
  `newborn:cold_wet` alert even though its brooder/cold-wet path is the relevant
  one (`observe-alerts.ts` uses `herd.colostrum?.newborns ?? 0`).
- **`newbornCare` is omitted entirely** unless the herd has either a colostrum
  record or a recorded bedding refresh, so a never-managed herd gives the agent
  no baseline numbers to react to.

## How to fix it

- Use one authority for bedding age in every read path:
  `beddingAgeDays(herd, clock.yearIndex * 365 + clock.day)` /
  `beddingDryFor` from `src/farmbench/engine/livestock-husbandry.ts`. Replace the
  `clock.day - beddingDay` expressions in `observe-views.ts` and
  `observe-alerts.ts`, and drop the `<= 2` duplicate.
- Publish the brooder block from `herd.brooderTempC ?? herd.speciesDetail?.brooderTempC`,
  and include `creepZoneWarmed`, `newbornHead` and `shelterKind` in
  `get_herd_status`'s `newborn` block.
- Split the observation flag into `coldWetExposure` (all stock) and
  `newbornColdWetRisk` (gated on `newbornHead > 0` or `daysSinceBirth <= 7`), and
  have the alert fire for any tracked newborn cohort (colostrum or
  `newbornHead`).
- Set the alert `enablingTool` to the precise action
  (`manage_livestock action=shelter`, `manage_livestock action=microclimate`,
  `husbandry_task task=bedding`) instead of the bare `manage_livestock`.

## Evidence

- Source: `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-views.ts` (newborn/coldWet block),
  `src/farmbench/engine/observe-alerts.ts` (`newborn:cold_wet` alert and
  `newbornCare` block), `src/farmbench/tools/registry/foundation.ts`
  (`get_herd_status` `newborn` block), `src/farmbench/engine/livestock-welfare.ts`
  (`creepAdequate`), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`,
  `lat.md/weather.md`.
- Runtime: dispatcher probes on `--seed 1` for `get_observation`,
  `get_herd_status`, `manage_livestock` microclimate/shelter and
  `husbandry_task task=bedding`; bedding age 3 days and year-boundary staged
  states; brooder before/after `register_species_detail`.

## Stage verdict

**Partial.** The forecast, herd cold-wet flag and all protection controls are
visible and callable, but the bedding window and brooder/creep readouts are
inconsistent enough to mislead an agent's protection decision.
