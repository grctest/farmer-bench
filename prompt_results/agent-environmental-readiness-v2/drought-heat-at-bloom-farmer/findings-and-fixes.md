# Findings and fixes - drought and heat at bloom

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 1 High, 3 Medium, 1 Low.

---

## F34-01 (High) - Anthesis heat never reaches bee pollination, honey or colony health

- Evidence class: source-verified.
- Location: crop heat `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`
  (699-728) and `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  (161-193, 262-265); bee path `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  (8-33) -> `src/farmbench/engine/bees.ts#pollinationFactor` (700-725) ->
  `#forageWeatherFactor` (734-758); apiary tick `src/farmbench/engine/bees.ts#createApiarySystem`
  (1260-1318).
- Why: heat loss is applied only to the crop stand's quality/kill. The bee
  service factor gets its weather from `forageWeatherFactor`, whose
  temperature term `0.25 + 0.75 * clamp((meanC - 5) / 20)` is 1 at any mean
  of 25 C or more, so 35-40 C flowering days have no effect. `bloomBonusForField`
  and the apiary nectar-flow formula do not read heat at all. A heat wave at
  anthesis can therefore cost the farmer yield while leaving honey, colony
  health and the pollination fee (unless the stand dies) unchanged.
- Exact fix: pass `floweringHeatYieldFactor(...)` (or a dedicated
  high-temperature term) into `canonicalPollinationFactor`/`forageIndex` and
  scale the apiary nectar flow by it; publish the factor in the apiary and
  contract `deliveryBasis`.
- Positive regression: a 34 C flowering day for corn yields a pollination
  factor below the 25 C day.
- Negative regression: a non-flowering crop keeps factor 1.

## F34-02 (Medium) - Two disagreeing drought severities

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#createApiarySystem` (1125-1135)
  versus `src/farmbench/engine/water-rights.ts#droughtSeverityForState`
  (310-319), used by `foundation.ts` (800-807) and `observe-views.ts`
  (3694-3695, 3806).
- Why: the apiary hardcodes event drought at 0.8 regardless of the event's
  severity band, adds 0.6 for a drought regime, and adds a dry-streak term;
  `droughtSeverityForState` returns the persisted event severity magnitude
  (with compound amplification) and 0 without an event. The same state can
  therefore be a zero-severity drought in the readout and a 0.8 desiccation in
  settlement, or vice versa for a regime.
- Exact fix: call `droughtSeverityForState` in the apiary tick, using the
  regime severity only when no event is active, and drop the local ladder.
- Positive regression: a light drought event yields the same severity in the
  apiary tick and `get_apiary_quality`.
- Negative regression: no drought yields 0 in both and the desiccation factor
  is 1.

## F34-03 (Medium) - Live regime path drops ET0 scaling; no agent-facing regime selection

- Evidence class: source-verified.
- Location: `src/farmbench/engine/weather.ts#applyClimateRegime` (1354-1410)
  versus `#applyClimateRegimeState` (1927-1980), selected at
  `#weatherForStateRead` (1995-2015); tool surface `get_climate`
  (`advanced-systems.ts` 2696-2730).
- Why: the enum variant scales `et0Mm` by regime (drought 1.25, heat 1.3, wet
  0.9, cool 0.85); the state variant - used whenever a persisted regime exists
  - leaves `et0Mm` untouched. The catalog-driven live path therefore applies
  less drying than the published regime. Separately, no tool mutates the
  regime; `get_climate` is read-only, so an agent can read but never select a
  regime.
- Exact fix: scale `et0Mm` in `applyClimateRegimeState` by the same regime
  factors (or delegate to `applyClimateRegime`), and keep regime selection a
  scenario/run-config input with the readout naming it.
- Positive regression: a drought regime under `applyClimateRegimeState` raises
  ET0 by 25%.
- Negative regression: neutral regime leaves ET0 unchanged.

## F34-04 (Medium) - Calibrated extremes are metadata; declared heat/drought triggers are not the live ones

- Evidence class: source-verified.
- Location: `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`
  (315-...); `#extremeTriggerBasis` (413-...); `#aspirationalExtremeIds`
  (430); `src/farmbench/engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C` (529),
  `#HEAT_DOME_REQUIRED_HOT_DAYS` (536), `#HEAT_DOME_LIVE_MONTHS` (577),
  `#heatDomeArmedForYear` (650-657).
- Why: the declared heat-dome trigger is "above 35 C for at least 5 July
  days", but the live dome arms on a 5-day streak at 32 C (July-only under live
  hazard enforcement) and its severity band is used only as a dome midpoint.
  The `severe_drought` row declares "PDSI below -3.5" with no live trigger at
  all; drought is a seeded event, not a PDSI computation. `derecho` is flagged
  aspirational with a derived wind band. The metadata is honest
  (`aspirational: true`, `extremeTriggerBasis`), but an agent reading
  `CALIBRATED_EXTREMES` gets numbers the simulation does not enforce.
- Exact fix: either implement the declared triggers as live bands or mark every
  metadata-only row `aspirational` and publish the live band beside it (the
  heat/derecho pattern) in the `get_extreme_outlook` readout.
- Positive regression: `aspirationalExtremeIds` includes `severe_drought` until
  a PDSI-based trigger exists.

## F34-05 (Low) - No apiary heat alert; dry-streak drought invisible to reads

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#apiaryAlerts` (854-978);
  `src/farmbench/engine/observe-alerts.ts` flowering-heat alert (1263-1271);
  `foundation.ts#apiaryQuality` (800-807).
- Why: the apiary alert list has no heat or drought entry, and the quality read
  only supplies drought severity when `droughtActiveForState` is true, so the
  apiary tick's dry-streak severity has no readout. The crop heat alert exists
  but points at `get_field_status`, not the hives.
- Exact fix: add an apiary alert for high flowering-heat days on linked bloom
  fields and for active drought severity, with `manage_bees` as the enabling
  tool.
