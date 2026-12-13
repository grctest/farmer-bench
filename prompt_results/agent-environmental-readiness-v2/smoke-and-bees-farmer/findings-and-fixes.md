# Findings and fixes - smoke and bees

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 0 High, 2 Medium, 3 Low.

---

## F40-01 (Medium) - Smoke taint and storage age accrue per tick, not per day

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees-winter-storage.ts` (90-106);
  `src/farmbench/engine/apiary-quality.ts#smokeHoneyTaintRisk` (77-90) and
  `#advanceHoneyStorage` (309-336); `src/farmbench/engine/bees.ts#createApiarySystem`
  (1487-1507).
- Why: `settleApiaryWinterAndStorage` is called on all four apiary ticks per
  day and passes `days = 1` to `smokeHoneyTaintRisk`. At smoke index 80 the
  risk is about 2.2 points per tick, 8.9 per day, so a single smoky day drops
  grade A to B and three days reach processing. `advanceHoneyStorage` likewise
  adds 1 to `storageDays` per tick, so the day counter runs about 4x the
  calendar and `sqrt(days)` loss is overstated. The parameters are named
  `days`, so this is a unit mismatch rather than a documented tick basis.
- Exact fix: call both helpers once per day (night phase) or pass
  `1 / PHASES_PER_DAY` per tick, and rename the parameter if a tick basis is
  intended.
- Positive regression: four ticks of one smoky day add the same taint as one
  night call.
- Negative regression: a clean day adds zero taint.

## F40-02 (Medium) - In-field pollination ignores smoke and drought while hive/contract forage includes them

- Evidence class: source-verified.
- Location: `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  (8-33) -> `src/farmbench/engine/bees.ts#forageWeatherFactor` (734-758)
  versus `src/farmbench/engine/apiary-quality.ts#forageIndex` (398-448) used
  at `bees.ts` 1295-1303 and 1728-1737.
- Why: the shared pollination path has temperature, rain and wind but no smoke
  or drought term, so a smoky bloom day still credits full pollination service
  to the crop, while the same day cuts hive honey and contract fees. Two
  "forage weather" authorities disagree.
- Exact fix: use `forageIndex` in `canonicalPollinationFactor` (with bloom,
  smoke and drought inputs) or add smoke/drought terms to
  `forageWeatherFactor`.
- Positive regression: a smoke-index-80 day reduces the pollination factor.
- Negative regression: a clean moderate day keeps the current factor.

## F40-03 (Low) - Apiary smoke alert lacks an enabling tool

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#apiaryAlerts` (908-916).
- Why: the smoke-taint alert has `requires` text but no `enablingTool`, while
  the water, mite, dearth and split alerts publish one. The action it should
  name is `manage_bees action=clean_storage`
  (`registry-livestock-bees-actions.ts` 1475-1543).
- Exact fix: add `enablingTool: 'manage_bees action=clean_storage'`.

## F40-04 (Low) - Apiary reads the raw cached smoke index, not the event-adjusted one

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts` (1136-1140) versus
  `src/farmbench/engine/work-windows.ts#assessWorkWindow` (206-212) and
  `#advanceWorkWindowNight` (166-181).
- Why: with a work-window seam present, `??` takes `today.smokeIndex` and
  ignores an active `wildfire_smoke` event; the work-window readout takes the
  max with the event smoke. An event that starts after the night cache is seen
  by the field tools before the bees.
- Exact fix: share one effective-smoke helper (cached index max event index)
  between the apiary and `assessWorkWindow`.

## F40-05 (Low) - No apiary readout of smoke index or work-window restriction

- Evidence class: source-verified.
- Location: `foundation.ts#apiaryQuality` (757-870);
  `observe-views.ts#projectApiaryBlocks` (3683-3834).
- Why: both publish downstream `forageIndex` and `smokeTaintPct` but not the smoke index or the work-window status that explains them; the agent must correlate a separate tool.
- Exact fix: include `smokeIndex` and `workWindowRestricted` in the apiary block.
