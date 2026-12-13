# Findings and fixes - Apple orchard (`apple`)

Ranked Critical / High / Medium / Low. No **Critical** finding was established from source: the core block loop exists, rejections are non-destructive, and no money mint was found. All findings are **source-verified** against the current tree; none is runtime-probed. Prior-report IDs are preserved where the root cause is the same, but every line number below is from the current source.

Counts: **Critical 0, High 1, Medium 5, Low 11**.

---

## H-01 - Provider-facing schemas for four block tools omit `field_id`

- Severity: **High**
- Evidence class: source-verified
- Symbols: `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` entries `prune_perennial_block` (`:238-271`), `harvest_perennial_block` (`:334-374`), `record_block_yield` (`:394-433`), `remove_perennial_block` (`:434-457`) declare no `inputSchema`; `src/farmbench/tools/registry.ts#fallbackInputSchema` (`:390-421`) and `#mutationToolArgKeys` (`:347-372`); `#exportToolSchemas` (`:1052-1084`); `src/farmbench/tools/input-schema-fallbacks.json` has no entry for these tool names.
- Why it matters: a tool without a hand-written schema gets a generated one, and the mutation-key filter keeps only arguments whose words appear in the tool name/description. None of these descriptions says "field", so `field_id`/`fieldId` is dropped even though every handler reads it (`registry/perennial-blocks.ts:248`, `:345`, `:405`, `:445`). A schema-conformant provider cannot address the block for pruning, harvest, yield recording or removal. `thin_perennial_fruit` does not have this problem because its schema is hand-written (`:281-308`).
- Exact fix: give each of the four entries an explicit `inputSchema` (mirroring `thin_perennial_fruit`: `fieldId`, `field_id`, plus `dry_run`) and add `['fieldId','field_id']` to `REQUIRED_TOOL_ARGS` for each, so an empty call fails as `VALIDATION_ERROR` with a named path. Alternatively add the tools to `CROSS_CUTTING_HANDLER_ARG_KEYS` and `REQUIRED_TOOL_ARGS`; the explicit schema is preferred because it is the typed contract.
- Positive regression: for each of the four tools, assert the exported `inputSchema.properties` contains `field_id` (and `fieldId` through the alias expansion) and that a call with a valid field reaches the handler.
- Negative regression: assert a call without a field argument is rejected at the boundary with `VALIDATION_ERROR` and `/field_id` in the issues, not `UNKNOWN_FIELD`.

---

## M-01 - Care-window alerts report false lateness and inflate severity

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` (`:1622-1628`); `#perennialBlockAlerts` prune branch (`:1679-1702`, severity `:1696`) and thin branch (`:1703-1718`, severity `:1712`).
- Why it matters: for a plain window, any day before `startDay` returns `365 - endDay + day` (`:1625`), so at day 50 the 100-160 thin window is reported as 255 days late with severity `medium`, although it has not opened yet. For a wrap window the same arithmetic also counts a window that closed before the block existed: a block established on day 200 is told its 350-70 prune is 130 days late. An agent can be pushed to skip the real window or to distrust the alert.
- Exact fix: in `daysPastWindow`, return 0 for `day < startDay` when `startDay <= endDay`; in `perennialBlockAlerts`, only count lateness for a window the block was alive for, e.g. `late = max(0, min(daysPastWindow(...), day - max(windowEnd, establishedDay of the relevant season)))`, or suppress the alert until the block's first full window.
- Positive regression: day 50, thin 100-160 -> `late = 0`, severity `low`, `nextOpenDay 100`, `nextOpenYearIndex` = current year.
- Negative regression: day 170 -> `late = 10`; day 191 -> `late = 31`, severity `medium`; and a block established day 200 gets no "130 days late" prune message for the season that closed on day 70 before it existed.

---

## M-02 - Block-card `nextTool` names an action outside its window

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (`:1528-1603`), `nextTool` (`:1581-1596`).
- Why it matters: `nextTool` returns `prune_perennial_block` whenever this season's prune is missing, and `thin_perennial_fruit` whenever this year's thin is missing, without checking the care windows. At day 200 an unpruned block is told to prune even though the 350-70 window is closed; the call is a guaranteed `PRECONDITION_FAILED`. The same view already computes `yearsToBearing` to avoid sending a juvenile block to a guaranteed `NOT_BEARING` (`:1581-1582`), so the omission is inconsistent with its own intent.
- Exact fix: compute `windowOpen` from `inWindow(day, profile.dormantStartDay, profile.dormantEndDay)` (and the thin equivalent) and return `end_day` (or a "wait until next opening" tool) when the window is closed; only name prune/thin while open.
- Positive regression: day 200, unpruned and unthinned -> `nextTool === 'end_day'` and the prune alert carries the next opening.
- Negative regression: day 10 (dormant window open) -> `nextTool === 'prune_perennial_block'`; day 120 -> `thin_perennial_fruit` when prune is done.

---

## M-03 - Thinning at the target crop load is a paid no-op

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#establishBlock` (`:455` seeds `cropLoadPct = targetCropLoadPct`), `#thinFruit` (`:567-610`), `#perennialBlockFactor` (`:1488-1491`), `#harvestBlock` (`:1014-1033`); `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` thin branch (`:1703-1718`).
- Why it matters: the factor only penalizes `load > target`; a load at or below target gets no benefit, and harvest quantity does not rise with load. Establishment already seeds the target, yet the thin alert fires every year and the action costs 32,000c/acre. The only non-waste use is reducing an already-overloaded block, and nothing in normal play raises the load above target.
- Exact fix: either make load a real trade-off in `harvestBlock` (higher load raises quantity and lowers grade, lower load raises grade), or stop charging at/below target and suppress the thin alert when `cropLoadPct <= targetCropLoadPct` (keeping the alert for an overloaded block).
- Positive regression: set load above target, then thin back to target -> factor improves and the charge buys a measurable quality recovery.
- Negative regression: leave load at target -> no thin alert and no charge; factor equals the no-thin case.

---

## M-04 - Donation (and refused-lot disposal) bypasses the lien gate

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `src/farmbench/tools/registry/community.ts` `donate` product branch (`:1380-1515`) and `#disposeRefusedLotForDonation` (`:217-245`); `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` (`:35-75`); contrast `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (`:1192-1195`) and `src/farmbench/tools/registry/market-channels.ts` forced-sale lien check (`:700-712`).
- Why it matters: the sale outlet refuses a pledged lot with `SALE_REQUIRES_LIEN_RELEASE`, but donation accepts a sound fruit lot and never calls `lienSaleGuard`. A pledged fruit lot can be given away (or a pledged refused lot destroyed at a loss) while it is collateral. The forced-sale outlet already refuses this, so the outlets disagree.
- Exact fix: call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` in the donation product branch before any transfer/disposal and return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien` (or `release_lien`) when blocked; apply the same guard in the processing refused-lot disposal or explicitly document that a lender-approved disposal is allowed.
- Positive regression: pledge a fruit lot, donate it -> `SALE_REQUIRES_LIEN_RELEASE`, inventory unchanged.
- Negative regression: release the lien, donate -> `OK`, lot consumed exactly once, no second posting on retry.

---

## M-05 - Structures NAV bucket carries the full basis while removal credits worn resale

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `scoring.ts#collectRawSums` (`:824-830`), `#structureNavBasisCents` (`:453-460`), `#structureWriteDownCents` (`:462-481`), `#environmentalQualityBreakdown` (`:607-611`), `#computeNav` (`:1063-1069`); `perennial-blocks.ts#removeBlock` (`:1386`).
- Why it matters: the structures bucket is priced at `fullResaleValueCents` when stamped, while removal credits worn `resaleValueCents`; the difference is published in the separate `environmentalQuality` bucket. Total NAV reconciles, but a consumer of the structures component alone sees an undepreciated block value while the status reports worn salvage. This is the NAV basis/resale caveat named in the prompt, confirmed at bucket level.
- Exact fix: price the structures bucket at condition-adjusted `resaleValueCents` (or publish the write-down inside the structures bucket) so the component equals the removal/sale quote; keep `computeNav().total` unchanged.
- Positive regression: after 30 days of wear, `breakdown.structures` for the block equals `resaleValueCents` and `removeBlock` salvage.
- Negative regression: total NAV is unchanged before/after the fix on a fixed state (the write-down moves buckets, not totals).

---

## L-01 - Alert `nextOpenDay` is stale while the window is open

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#nextWindowOpen` (`:1635-1646`, `nextOpenDay: startDay` at `:1643`); alerts at `:1691`, `:1707`, `:1723-1728`.
- Why it matters: at day 10 inside the 350-70 dormant window, the prune alert says `nextOpenDay 350` although the enabling tool works now. At day 120 inside 100-160 it says `nextOpenDay 100` (a past date). The registry's `careWindowData` already models the correct shape (`open ? null : startDay`, `registry/perennial-blocks.ts:129-133`).
- Exact fix: make `nextWindowOpen` return `null`/the current day and `nextOpenYearIndex = yearIndex` when the window is currently open, and align the alert type with `careWindowData`.
- Positive regression: day 10, dormant 350-70 -> `nextOpenDay` is null/now, not 350.
- Negative regression: day 100 -> `nextOpenDay 350`, `nextOpenYearIndex` = current year.

---

## L-02 - `recordBlockDiseasePressure` has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (`:791-813`).
- Why it matters: a grep over `src/farmbench` finds only the definition. Disease pressure can only be inherited at establishment through `orchardReplantSuccessorPressure` (`:443-446`, `:825-852`). The disease drag (`:1498-1500`), the disease alert (`:1743-1761`) and the replant successor pressure therefore never accrue from play, although `lat.md/crops.md:103` describes the helper as persisting stand disease.
- Exact fix: call it from the stand-health/Night path that already tracks block disease, or remove it and correct the doc sentence; if kept, add an invariant bound (0..100) for the persisted stamp.
- Positive regression: force a disease event on a block -> `diseasePressurePct` persists, the factor drops and `perennial:disease:<fieldId>` appears.
- Negative regression: a clean block -> `diseasePressurePct` is undefined, the factor is neutral and no disease alert is emitted.

---

## L-03 - `recordBlockSkippedYear` is exported with no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` (`:860-902`); internal `#backfillSkippedYears` (`:938-965`).
- Why it matters: harvest backfills skipped years internally; the exported skip tool has no caller outside its own module, so the public skip path is dead while `lat.md/crops.md:103` presents it as the skipped-year persistence path.
- Exact fix: call it from the skip/unharvested path (or delete the export and keep only the internal backfill) and correct the doc.
- Positive regression: skip a bearing year -> a `skipped` marker persists and is excluded from the biennial mean.
- Negative regression: a second marker for the same year is rejected and history stays bounded to four.

---

## L-04 - `chillHours` in every perennial profile is dead data

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`:117`, `:133`, `:149`, `:165`, `:186`); no reader in `src/farmbench`; `get_perennial_profiles` does not expose it (`registry/perennial-blocks.ts:473-509`).
- Why it matters: each profile advertises a chill requirement (apple 900) that never gates dormancy, bloom, bearing or risk and is not even visible to an agent. It invites future callers to trust a number nothing enforces.
- Exact fix: consume `profile.chillHours` in the block phenology/bearing path (for example via the existing chill/vernalization authority) or remove the field from every profile.
- Positive regression: a low-chill year measurably lowers the block factor or defers bearing; a normal-chill year is unchanged.
- Negative regression: removing the field changes no other profile's yield or establishment value across apple, grape, peach, cherry and strawberry.

---

## L-05 - No invariant ties a block to exactly one PERENNIAL structure

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#removeBlock` (`:1352-1364` now rejects a missing structure) and `src/farmbench/engine/state/invariants-extra.ts` block validation (`:513-529`), structure ids (`:197-203`).
- Why it matters: removal is now non-destructive when the structure is missing, but an orphan `PERENNIAL-<fieldId>` structure with no block (or a block with a mismatched structure) is not detected by any invariant. An orphan structure can be sold through `sell_structure` because the occupancy gate only looks for a live block (`registry/structures.ts:56-82`).
- Exact fix: add an invariant asserting, per field, `perennialBlock !== undefined` iff exactly one `PERENNIAL-<fieldId>` structure exists, with matching acreage/crop metadata.
- Positive regression: remove a block -> both the block and its structure are gone and the invariant passes.
- Negative regression: delete only the structure -> the invariant fails with a named field.

---

## L-06 - A paid prune suppresses later frost re-stamping for the rest of the crop year

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (`:557-560`); `#blockWinterInjuryPctForCold` (`:745`).
- Why it matters: pruning a block that carried an injury stamp writes `lastFrostInjuryYearIndex = clock.yearIndex`; the cold-stamp function then refuses to stamp again in that crop year. An early prune therefore immunizes the block from all later winter cold, even a much harder freeze.
- Exact fix: track the cleared stamp separately from the injury stamp, or suppress re-stamping only while the injury value that was cleared remains the latest observation; alternatively allow a new stamp when the new severity exceeds the cleared one.
- Positive regression: prune early, then observe a hard freeze below hardiness -> new injury is stamped and the factor drops.
- Negative regression: prune after a stamp -> the injury is cleared, the factor recovers and no duplicate ledger move occurs.

---

## L-07 - Harvest quality is applied to both quantity and grade price

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`:1014-1033`).
- Why it matters: `qualityFactor` scales quantity (`:1014-1022`) and also selects the grade whose factor scales price (`:1023-1030`). A factor of 0.7 loses value twice (about 0.7 x 0.85 = 0.595). If only the grade was meant to carry quality, low-quality harvests are under-valued; if both are intended, the compounded loss is undocumented and uncalibrated.
- Exact fix: decide the model - use quality only for grade/price, or document and calibrate the double application in `lat.md/crops.md` and the profile bands.
- Positive regression: a US No. 2 block's value equals the documented grade factor times an un-quality-adjusted quantity.
- Negative regression: a US No. 1 block's value equals quantity x price with exactly one quality multiplier.

---

## L-08 - Several block refusals lack reason, next bearing year or enabling tool

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`:986-993` `NOT_BEARING`), `#establishBlock` (`:413-415`, `:419-424` `PRECONDITION_FAILED`); `src/farmbench/tools/registry/perennial-blocks.ts` harvest failure data (`:359-371`).
- Why it matters: `NOT_BEARING` returns only the code; the handler adds `{ fieldId }`. It does not say the current age, the first bearing year (which `perennialBlockView.nextHarvestYearIndex` already computes at `:1597-1601`) or the tool to use. Existing-block and same-year re-establish refusals are bare `PRECONDITION_FAILED`. An agent must query status to recover.
- Exact fix: add `reason`, `ageYears`, `nextHarvestYearIndex`/`enablingTool: 'get_perennial_status'` to the `NOT_BEARING` data, and `reason` plus `enablingTool` (`remove_perennial_block` or `end_day`) to the establishment refusals.
- Positive regression: harvest a 1-year apple block -> `NOT_BEARING` with `nextHarvestYearIndex = establishedYearIndex + 3` and an enabling tool.
- Negative regression: harvest a bearing block -> no refusal and the same data fields are absent.

---

## L-09 - `sell_perennial_fruit` drops the enabling tool from a lien refusal

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (`:1192-1195`); `src/farmbench/tools/registry/perennial-blocks.ts` sale failure data (`:390`); contrast `#removeBlock` (`:1365-1382`).
- Why it matters: `lienSaleGuard` returns `enablingTool` (`lender.ts:867-872`), but the sale engine returns only the code and the registry returns `{ lotId }`. The agent is told a release is required but not whether to call `release_lien` or `pay_off_lien`.
- Exact fix: propagate `reason` and `enablingTool` from the guard through `sellPerennialFruitLot`'s failure result and the registry data.
- Positive regression: pledge a lot, sell -> `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` equal to the guard's answer.
- Negative regression: release the lien, sell -> `OK` and the lot is consumed once.

---

## L-10 - `tool-catalog.md` still claims perennial order collisions that no longer exist

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `lat.md/tool-catalog.md:65`; current orders in `src/farmbench/tools/registry/perennial-blocks.ts` (`:139`, `:239`, `:273`, `:335`, `:376`, `:395`, `:435`, `:459`, `:516`).
- Why it matters: the doc says entries are shared with crop-animal-expansion at 147-150.85 and intercropping at 151-154. Current perennial orders are 146.6-150.85; the only nearby other orders are 146.2/146.3/146.5 and integer 150, with no duplicate values. The stated tie-break hazard is stale.
- Exact fix: update `lat.md/tool-catalog.md:65` to the current order range and remove the collision claim (or renumber if a collision is reintroduced).
- Positive regression: a script extracting all `order:` values from `registry/*.ts` reports no duplicate for the perennial entries, matching the doc.
- Negative regression: if a future entry reuses an order, the doc's tie-break warning must reappear.

---

## L-11 - `frostHarvestGateForField` has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (`:779-811`); referenced only in comments at `weather.ts:1439`, `:1497`.
- Why it matters: `lat.md/crops.md:103` says it "falls back to the perennial block's crop id when a field has no annual stand, so a pure block gets the same hardiness and protected-buffer frost verdict." No harvest path calls it: `harvest_perennial_block` goes straight to `harvestBlock`, and the annual harvest order calls `frostHarvestGate` with an explicit crop id (`registry-work-order-harvest.ts:535`, `:876`). A block harvest therefore gets no frost verdict from this helper.
- Exact fix: call `frostHarvestGateForField` from the block harvest path (before minting the lot) or remove the helper and the doc sentence.
- Positive regression: a forecast below apple hardiness on a block field triggers the same gate/warning as an annual apple stand.
- Negative regression: a warm forecast leaves the block harvest unaffected and `gated: false`.

---

## Prior findings disposition (preserved IDs, current status)

| Prior ID | Current status | Evidence |
|---|---|---|
| M-01 (prune season across New Year) | **Resolved** | `lastPruneSeasonStartYear` + `careSeasonStartYear` (`perennial-blocks.ts:367-396`, `:528-536`, `:1481-1487`) |
| M-02 (nextOpenYearIndex one year too far) | **Partially resolved**: year index fixed (`:1641-1645`), but false lateness remains (M-01) and `nextOpenDay` is stale while open (L-01) | `:1622-1646` |
| M-03 (thinning cost-only) | **Open** as M-03 | `:455`, `:1488-1491`, `:1014-1033` |
| M-04 (donation bypasses lien) | **Open** as M-04 | `community.ts:1380-1515` |
| L-01 (disease helper dead) | **Open** as L-02 | `perennial-blocks.ts:791-813` |
| L-02 (skip helper dead) | **Open** as L-03 | `:860-902` |
| L-03 (`isCatalogCropId` no caller) | **Resolved**: called by `findCropDefinition` | `catalog/crops.ts:240` |
| L-04 (removeBlock tolerates missing structure) | **Partially resolved**: missing structure now rejected (`:1352-1364`); no block<->structure invariant (L-05) | `:1352-1364`; `invariants-extra.ts:513-529` |
| L-05 (frost re-stamp suppressed) | **Open** as L-06 | `:557-560`, `:745` |
| L-06 (order collisions) | **Resolved** in source; the doc claim is stale (L-10) | `perennial-blocks.ts:139-516`; `lat.md/tool-catalog.md:65` |
| L-07 (quality applied twice) | **Open** as L-07 | `:1014-1033` |
| L-08 (salvage undepreciated) | **Invalidated (still)**: PERENNIAL structures wear in the Night pass | `structure-wear-night.ts:15-53`; `machinery.ts:574-586` |
| NEW-01 (`chillHours` dead) | **Open** as L-04 | `perennial-blocks.ts:117-186` |
