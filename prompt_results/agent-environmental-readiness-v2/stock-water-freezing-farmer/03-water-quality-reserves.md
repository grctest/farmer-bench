# Stage 3 - Water quality and reserves

`reserveQualityReport`, thirst tiers, and freeze-driven mortality.

## What works

- `livestock-reserves.ts#reserveQualityReport` (`296-350`) rolls up feed and
  water quality, frozen fraction, usable litres and days of cover, and emits
  `low feed quality`, `water frozen`, `feed under one day`, `water under one
  day` alerts from the same shares that drive mortality.
- `dailyMortality` (`livestock-reserves.ts:196+`) includes water-shortfall and
  thermal terms; `conditionDrift` subtracts up to 0.35 for a water shortfall
  (`livestock-reserves.ts:164-167`).
- Drought reserves are capped at current-day need through
  `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`, and `reserveCoverageDays` returns
  the 999 sentinel at zero need (`lat.md/nutrient-herd-detail.md#Reserves and mortality`).
- Water tests discount nitrate > 200 ppm and salinity > 8 ppt
  (`waterQualityFromTest`, `livestock-reserves.ts:86-99`).

## What is broken or missing

1. **The reserve report shown in the observation is computed at 10 C.**
   `RESERVE_REPORT_INPUT` hardcodes `tMinC: DEFAULT_ALERT_T_MIN_C` = 10
   (`observe-alerts.ts:2642-2646`, `livestock-reserves.ts:722`), so
   `frozenWaterFraction` in `nutrition` is always 0 and the freeze/cover alert
   branches never fire from `get_observation`. Severity: High.
2. **The report ignores tested quality.** `reserveQualityReport` computes
   `waterQuality` from freeze only (`livestock-reserves.ts:325`), not from the
   persisted `qualityScore`, nitrate or salinity, while the tick multiplies
   `qualityScore` into availability (`livestock-tick-helpers.ts:208-216`).
   Severity: Medium.
3. **Caller-asserted water quality.** `manage_livestock water action:test`
   accepts `nitratePpm`/`salinityPpt` (defaults 12 ppm / 0.4 ppt) and writes the
   derived quality into state (`registry-livestock.ts:2180-2204`), and
   `heated` is a caller boolean. The quality that drives mortality can be
   asserted rather than measured. Severity: Medium.
4. **Thirst tiers are not named.** The report exposes only days remaining and
   alert strings; there is no tier label (adequate / stressed / critical) and
   no enabling-tool link in the tool payload, so an agent must infer urgency
   from days-of-cover alone.

## Fixes

- Thread real weather into `RESERVE_REPORT_INPUT` and make the report consume
  `qualityScore`.
- Derive test analytes from persisted state (or mark the echoes
  `basis: 'caller-supplied'`) and refuse `heated` on a test.
- Publish a tier field and an `enablingTool` next to each alert string.
