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
- Re-verified: `src/farmbench/engine/livestock-depth.ts:205-252` and
  `src/farmbench/engine/livestock-tick.ts:1416-1419` (source-verified). A
  second consumer has the same mismatch:
  `src/farmbench/engine/livestock-movements.ts:551` also passes
  `lot.productId`.
- Improved fix: key the table by catalog product id or feed composition, and
  pass the actual kg of that ingredient consumed per head - not
  `feedNeedPerHead` (the whole ration need) - from both consumers. Add a unit
  test with a real urea/cottonseed lot over its limit.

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
- Re-verified: `src/farmbench/engine/livestock-tick.ts:1440-1441`
  (source-verified); `lotHazard` still omits the assay.
- Improved fix: mirror the sibling consumer
  `src/farmbench/engine/livestock-movements.ts:566`, which already adds
  `feedSafetyAssay(lot) === 'contaminated'`, and scale the factor by assay
  grade (`contaminated` > `suspect` > `safe`). A shared `activeLotHazard()`
  helper would keep the tick and the movement-vector check from diverging
  again.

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
- Re-verified: `FEED_HAZARD_LOT` appears only in
  `src/farmbench/engine/livestock-depth.ts:108,139`; no alert builder emits it
  (source-verified).
- Fix assessment: Valid as written; gate it on the same causes as the
  downgrade (see NEW-01).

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
- Re-verified: the description at `src/farmbench/tools/livestock/livestock.ts:91`
  still omits `manage_feed_safety`; the schema key list includes it at
  `src/farmbench/tools/input-schema-fallbacks.ts:742` and merges it at `:980`
  (source-verified).
- Fix assessment: Valid as written.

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
- Re-verified: `src/farmbench/engine/livestock-health.ts:257-271`,
  `src/farmbench/engine/livestock-tick.ts:1443-1446` (source-verified;
  `(4,1)` and `(2,1)` both clamp to 0).
- Fix assessment: Valid as written.

## New findings (enhancement pass)

### NEW-01 (Medium) - Active-lot downgrade is silent unless the amount table matches

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/livestock-tick.ts:1440-1461`
  (`advanceHerdForTick`), `src/farmbench/engine/livestock-depth.ts:128-130`
  (`feedHazardLotNotice`).
- Why: `lotHazard` is true for wet holding, damp, spoilage or copper mismatch
  as well as `probe.hazardous`, but the only notice is built by
  `feedHazardLotNotice`, which returns null unless `feedHazardTrigger` fires -
  i.e. unless the amount table matches. Because the table never matches
  catalog product ids (F1), every active-lot downgrade in practice is silent:
  `feedQuality` drops and `hazardHealthPenalty`/`hazardMortality` apply with
  no notice, contrary to the comment "the downgrade above is never silent"
  (`:1450-1451`).
- Exact fix: build the notice from the actual hazard causes (assay, wet
  holding, damp, spoilage, copper) instead of routing through the amount
  table - e.g. pass explicit cause flags into `feedHazardLotNotice` and name
  them in the message - keeping the idempotent id.
- Regression scenario (positive): a low-moisture lot with
  `storageQuality.storageLossPct = 0.2` produces a `FEED_HAZARD_LOT` notice
  naming spoilage on the first night and no duplicate on the second.
- Regression scenario (negative): a clean lot (normal moisture, no spoilage,
  safe assay, no copper mismatch) produces no notice and leaves `feedQuality`
  unchanged.

## Enhancement pass summary

- F1 - Confirmed High (source-verified); scope extended to
  `livestock-movements.ts:551`.
- F2 - Confirmed Medium (source-verified); improved fix points at the sibling
  consumer that already honours the assay.
- F3 - Confirmed Medium (source-verified).
- F4 - Confirmed Low (source-verified).
- F5 - Confirmed Low (source-verified).
- NEW-01 - New Medium (silent hazard-lot downgrade).
- Carried F1/F2 (handler refusal, assay-derived `moldRisk`) - Confirmed
  resolved and not re-reported.
- Not re-checked: 365-day persona economics, storage/mycotoxin drift over a
  season (runtime not re-probed).
