# Findings and fixes - feed-hazard auditor farmer

Evidence classes: source-verified (file:line), committed-artifact,
runtime-probed (none), historical.

## Ranked findings

### F1 - High - amount-based `feedHazard` never matches real catalog lots

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/livestock-depth.ts#feedHazard`,
  `#feedHazardTrigger`, `#feedHazardLotNotice`;
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- Why: the hazard table keys on display strings `nitrate-rich forage`,
  `moldy grain`, `whole cottonseed`, `urea` (`livestock-depth.ts:209-239`),
  while the tick passes `hazardLot.productId` (`livestock-tick.ts:1416-1419`).
  Catalog product ids never equal those strings, so `probe.hazardous` is
  always false and the amount-based detections (urea, cottonseed, nitrate,
  moldy grain) are unreachable. The active-lot downgrade then only fires on
  wet holding, damp, spoilage or copper.
- Exact fix: key the hazard table by catalog product id (or feed
  composition) and add a unit test that feeds a real urea/cottonseed lot over
  its limit.
- Regression, positive: feeding a catalog urea lot above 0.1 kg/head raises
  `FEED_HAZARD_LOT` and applies the health/mortality penalty.
- Regression, negative: a safe oat lot at normal rate leaves `feedQuality`
  unchanged and posts no hazard notice.

### F2 - Medium - contaminated assay is not part of the Night lot-hazard test

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
  (`:1440-1441`), `src/farmbench/engine/livestock-depth.ts#feedSafetyAssay`.
- Why: the active-lot hazard is `probe.hazardous || wetHolding || damp ||
  spoilage || copperMismatch`. `feedSafetyAssay(lot)` (which reuses a
  persisted `hazardAssay`) is not consulted. A lot stamped
  `hazardAssay: 'contaminated'` with low moisture and no storage loss can be
  fed without an assay-driven downgrade.
- Exact fix: add `feedSafetyAssay(hazardLot) !== 'safe'` to `lotHazard` and
  scale the factor by the assay grade.
- Regression, positive: a low-moisture lot with `hazardAssay:'contaminated'`
  triggers the downgrade and notice.
- Regression, negative: a `safe` assay lot with normal moisture is unchanged.

### F3 - Medium - `FEED_HAZARD_LOT` has no alert projection

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice`,
  `src/farmbench/engine/observe-alerts.ts`,
  `src/farmbench/engine/observe-views.ts#buildObservation`.
- Why: the notice code is written only into `state.notices`
  (`livestock-depth.ts:139`); no alert builder emits a `FEED_HAZARD_LOT`
  alert, unlike predation or species-chore notices. An agent that reads
  alerts rather than the raw notice stream misses the hazard.
- Exact fix: add a `feedHazardAlerts(state)` projection that maps
  `FEED_HAZARD_LOT` notices to alerts with `enablingTool:
  'manage_livestock action=manage_feed_safety'` and merge it in
  `observe-views.ts`.
- Regression, positive: after a hazardous feed night, one
  `FEED_HAZARD_LOT` alert with the enabling tool appears.
- Regression, negative: no hazard notice yields no alert.

### F4 - Low - `manage_feed_safety` is missing from the tool description

- Evidence: source-verified.
- File/symbol: `src/farmbench/tools/livestock/livestock.ts` (line 91
  description), `src/farmbench/tools/input-schema-fallbacks.ts`
  (`V6_MANAGE_LIVESTOCK_ACTION_KEYS`, `feedSafetyAction`).
- Why: the schema now admits `manage_feed_safety` and `feedSafetyAction`
  (`input-schema-fallbacks.ts:742-746`, `:1085`), but the `manage_livestock`
  description does not list the action. The earlier "schema key set" half of
  the item is resolved; the description half remains.
- Exact fix: add `manage_feed_safety (sample|hold|release|dispose|replace)`
  to the description string.
- Regression, positive: the description lists the action and an agent can
  discover it.
- Regression, negative: unknown actions still return the existing error.

### F5 - Low - hazard factor is binary despite a dose-shaped signature

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
  (`:1443-1446`), `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`.
- Why: `feedHazardHealthFactor(4, 1)` and `(2, 1)` both clamp to 0
  (`livestock-health.ts:269-270`), so medium and high hazards produce the
  same zero-quality outcome.
- Exact fix: pass a hazard magnitude proportional to severity (for example
  `probe.risk === 'high' ? 4 : 1.5`) against a meaningful tolerance, and
  assert the medium/high factors differ.
- Regression, positive: a medium hazard yields a factor between 0 and 1.
- Regression, negative: a non-hazard yields factor 1.
