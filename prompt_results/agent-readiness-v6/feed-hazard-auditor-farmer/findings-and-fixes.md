# Findings and fixes — feed-hazard auditor (77)

All **source-verified** unless noted. No source modified. Prompt-note IDs: F1/F2 (old) resolved — confirmed, not re-reported; old F3/F4 still open — kept below as F2/F4 to preserve traceability (renumbered in this audit's ranking: read "old F3" = F2 here).

## F1 (High) — `replace` launders contaminated lots into clean lots at full value, any product/unit
- Evidence: `feedSafetyFollowup` replace branch (`registry-livestock-followups.ts:1302-1331`): finds any non-quarantined `replacementLotId`, adds source `quantity+valueCents` into it, splices source. No product/unit/assay/moisture check, no weighted assay transfer, no ledger posting. `dispose` (:1265-1301) similarly posts no cash loss.
- Fix: in replace branch require `replacement.productId===lot.productId && replacement.unit===lot.unit && feedSafetyAssay(replacement)==='safe'` (else `PRECONDITION_FAILED`+enablingTool); write merged lot with quantity-weighted `moisturePct` and `hazardAssay` = worst-of(source assay, replacement assay) recomputed via `feedSafetyAssay` on the merged fields; post the hazard write-down (source value × (1−valueFactor)) to `losses`/cash via `postLedgerEntry`. In dispose, post debit `losses`/credit `inventory` (verify chart direction against `ledger.ts#CHART_OF_ACCOUNTS`) instead of debit-inventory/credit-feed, so cash/NAV cannot rise on disposal.
- Regressions: (+) clean same-product kg replacement merges with weighted assay and posted write-down; feedable only if merged assay < contaminated. (−) moldy hay → clean bu grain replacement → `PRECONDITION_FAILED`, both lots unchanged; dispose contaminated lot → cash unchanged, inventory NAV down by lot value, no `inventory` debit mint.

## F2 (Medium; old F3 still open) — Quarantine path undiscoverable: no advertised action, no `feedSafetyAction` in schema/description
- Evidence: `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3258-3289`) lacks `manage_feed_safety`; tool description (`livestock.ts:91`) omits it plus `feedSafetyAction`/`replacementLotId`/`allowHazard`; handler requires `action=manage_feed_safety` **and** `feedSafetyAction=<sub>` (`registry-livestock-followups.ts:1221`), else `VALIDATION_ERROR`.
- Fix: add `'manage_feed_safety','feed_safety'` to `MANAGE_LIVESTOCK_ACTIONS`; extend description + fallback schema keys (`feedSafetyAction: sample|hold|release|dispose|replace`, `replacementLotId`, `allowHazard`) in `tools/livestock/livestock.ts` / `tools/input-schema-fallbacks.ts`; in `feedSafetyFollowup`, also accept bare sub-actions (`action:'hold'` routed from `manageLivestock`) so refusal enabling text works verbatim.
- Regressions: (+) schema-driven call `action=manage_feed_safety, feedSafetyAction=hold` succeeds and subsequent feed → `FEED_HOLD`. (−) unknown sub-action → `VALIDATION_ERROR` naming valid sub-actions, state unchanged.

## F3 (Medium) — Assay stamp lock-in: hold freezes `hazardAssay`; release/dry never re-assay
- Evidence: hold stamps assay (`:1242-1253`); `feedSafetyAssay` returns stamp first (`livestock-depth.ts:475`); release clears only `quarantined` (:1254-1264); drying `dryBatch` does not clear/refresh `hazardAssay` on the dried lot (`storage.ts:896-921` spreads dried lot fields).
- Fix: on `release`, recompute assay from current moisture/quality (clear stamp if derived assay improves); in `dryBatch`/`aerateStorage` completions and Night `advanceStoredCropQuality`, delete stale `hazardAssay` when derived assay differs; add `assayBasis` (stamp vs derived) to sample/status output.
- Regressions: (+) hold contaminated lot → dry to ≤14% → sample shows derived `safe`/`suspect`, feed allowed (suspect penalty) — or explicitly still refused with basis named. (−) safe-stamped lot whose moisture rises ≥18% re-assays `contaminated` and feed refuses.

## F4 (Medium; old F4 still open) — `FEED_HAZARD_LOT` notice unreachable for real SKUs; no alert projection
- Evidence: `feedHazardLotNotice` requires `feedHazardTrigger` (literal ingredient table, `livestock-depth.ts:91-142,205-252`); tick calls it only inside the downgrade block (`livestock-tick.ts:1426-1435`) where wet/damp/spoilage/copper hazards have non-matching `productId`s; grep: `FEED_HAZARD_LOT` occurs only in `livestock-depth.ts` — no `observe-alerts.ts` projection/enabling tool.
- Fix: change tick to pass the computed `lotHazard`/reason set into `feedHazardLotNotice` (trigger on `lotHazard`, not ingredient lookup); add an observe-alerts projection mapping `FEED_HAZARD_LOT` → alert with `enablingTool:'manage_livestock action=manage_feed_safety'`.
- Regressions: (+) damp (moisture 20%) active lot Night → downgrade + `FEED_HAZARD_LOT` notice + observation alert naming lot/herd/tool. (−) clean dry lot Night → no notice/alert, `feedQuality` unchanged.

## F5 (Medium) — Refusal bypassable by `allowHazard:true`; suspect mold masks copper toxicity
- Evidence: refusal condition `input['allowHazard']!==true` (`registry-livestock.ts:689-692`); `assessFeedHazard` early-returns mycotoxin for suspect/moldy before forbidden/copper checks (`livestock-ration.ts:397-424`).
- Fix: reorder `assessFeedHazard` to evaluate forbidden/copper before mold (return combined code or copper priority for sheep+`mineral-mix`); refuse assay-`contaminated` regardless of `allowHazard` (reserve `allowHazard` for suspect with recorded confirmation + notice), or require `confirmHazard:true` echoing lot id.
- Regressions: (+) sheep + `mineral-mix` + suspect lot → `FEED_HAZARD_REFUSED`/`COPPER_TOXICITY` unchanged state even with `allowHazard:true` (contaminated) . (−) suspect non-copper lot with `allowHazard:true` feeds at 0.7×/2hp and result echoes the override.

## F6 (Medium) — Recovery unit mismatch + dual hazard authorities (assay vs mycotoxin index)
- Evidence: feed requires `unit==='kg'` lots (`registry-livestock.ts:533`); `dryBatch` requires `unit==='bu'` (`storage.ts:761-772` → `NON_GRAIN_LOT`); `get_storage_status` index uses weather-mean temp (`observability.ts:243-255`) vs Night 25°C assumption (`market-system.ts:450`) vs assay moisture/quality thresholds. No writer maps index→assay.
- Fix: publish `feedSafetyAssay`+basis in `get_storage_status` rows (single feed-side authority), and either accept kg lots in a feed-drying path (with mass-loss shrink) or state in feed refusal/`FEED_HOLD` results that kg lots cannot be dried (enabling tool = replace/dispose). Align the status temperature basis constant with the Night provisional in one exported constant.
- Regressions: (+) status row for a moisture-20% kg lot shows assay `contaminated` consistent with feed refusal. (−) `manage_storage dry` on kg lot returns `NON_GRAIN_LOT` with enabling recovery tool named (already coded — pin it).

## Confirmed-closed
Old F1 (refusal with hazard/assay/enabling, unchanged state) and old F2 (`moldRisk=max(assay,caller)`) verified at `registry-livestock.ts:666-708`. Night stored-quality (`agronomy.ts:2092`), wet clocks (`market-system.ts:407`), and sale grade (`drying.ts#effectiveGradeForLot`) have live callers.
