# Findings and fixes - Vineyard (`grape`)

Ranked Critical / High / Medium / Low. No **Critical** finding was established from source: the core block loop exists, rejections are non-destructive, and no money mint was found. All findings are **source-verified** against the current tree; none is runtime-probed. Prior IDs are preserved where the root cause is shared, but every line number is current.

Counts: **Critical 0, High 1, Medium 5, Low 11**.

---

## H-01 - Provider-facing schemas for four block tools omit `field_id`

- Severity: **High**
- Evidence class: source-verified
- Symbols: `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` entries `prune_perennial_block` (`:238-271`), `harvest_perennial_block` (`:334-374`), `record_block_yield` (`:394-433`), `remove_perennial_block` (`:434-457`) declare no `inputSchema`; `src/farmbench/tools/registry.ts#fallbackInputSchema` (`:390-421`) and `#mutationToolArgKeys` (`:347-372`); `#exportToolSchemas` (`:1052-1084`); `src/farmbench/tools/input-schema-fallbacks.json` has no entry for these tool names.
- Why it matters: the mutation-key filter keeps only arguments whose words appear in the tool name/description. None of these descriptions says "field", so `field_id`/`fieldId` is dropped even though every handler reads it (`registry/perennial-blocks.ts:248`, `:345`, `:405`, `:445`). A schema-conformant provider cannot address the block for pruning, harvest, yield recording or removal. `thin_perennial_fruit` is unaffected because its schema is hand-written (`:281-308`).
- Exact fix: give each of the four entries an explicit `inputSchema` (mirroring `thin_perennial_fruit`: `fieldId`, `field_id`, plus `dry_run`) and add `['fieldId','field_id']` to `REQUIRED_TOOL_ARGS`, so an empty call fails as `VALIDATION_ERROR` with a named path.
- Positive regression: for each tool, assert the exported `inputSchema.properties` contains `field_id` (and `fieldId` through alias expansion) and a valid field call reaches the handler.
- Negative regression: a call without a field argument is rejected at the boundary with `VALIDATION_ERROR` and `/field_id`, not `UNKNOWN_FIELD`.

---

## M-01 - Care-window alerts report false lateness and inflate severity

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` (`:1622-1628`); `#perennialBlockAlerts` prune branch (`:1679-1702`, severity `:1696`) and thin branch (`:1703-1718`, severity `:1712`).
- Why it matters: for a plain window, any day before `startDay` returns `365 - endDay + day` (`:1625`), so at day 50 the 110-170 thin window is reported 245 days late with severity `medium` although it has not opened. For the wrap prune window the same arithmetic counts a window that closed before the block existed: a block established on day 200 is told its 345-60 prune is 140 days late.
- Exact fix: return 0 for `day < startDay` when `startDay <= endDay`; in `perennialBlockAlerts`, only count lateness for windows the block was alive for (cap against establishment day or suppress until the first full window).
- Positive regression: day 50, thin 110-170 -> `late = 0`, severity `low`, `nextOpenDay 110`, current-year opening.
- Negative regression: day 180 -> `late = 10`; day 201 -> `late = 31`, severity `medium`; a day-200-established block gets no false "140 days late" prune message.

---

## M-02 - Block-card `nextTool` names an action outside its window

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (`:1528-1603`), `nextTool` (`:1581-1596`).
- Why it matters: it returns prune whenever this season's prune is missing and thin whenever this year's thin is missing, without checking the windows. At day 200 an unpruned block is told to prune even though 345-60 is closed, guaranteeing `PRECONDITION_FAILED`. The same view already avoids sending a juvenile block to `NOT_BEARING` (`:1581-1582`).
- Exact fix: compute `windowOpen` with `inWindow` and return `end_day` (or a next-opening hint) while closed; name prune/thin only while open.
- Positive regression: day 200, unpruned/unthinned -> `nextTool === 'end_day'`.
- Negative regression: day 10 (dormant open) -> prune; day 120 with prune done -> thin.

---

## M-03 - Thinning at the target crop load is a paid no-op

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `#establishBlock` (`:455`), `#thinFruit` (`:567-610`), `#perennialBlockFactor` (`:1488-1491`), `#harvestBlock` (`:1014-1033`), `#perennialBlockAlerts` thin branch (`:1703-1718`).
- Why it matters: the factor only penalizes `load > target` (grape target 70, `:140`); a load at or below target gets no benefit, and harvest quantity does not rise with load. Establishment seeds the target, yet the thin alert fires every year and the action costs 26,000c/acre (`:143`). Only reducing an already-overloaded block is useful, and nothing in normal play raises the load.
- Exact fix: either make load a real trade-off in `harvestBlock` (higher load -> more quantity, lower grade; lower load -> better grade), or stop charging at/below target and suppress the thin alert unless `cropLoadPct > targetCropLoadPct`.
- Positive regression: overload, then thin to target -> factor improves and the charge buys measurable recovery.
- Negative regression: load at target -> no thin alert, no charge, factor equals the no-thin case.

---

## M-04 - Donation (and refused-lot disposal) bypasses the lien gate

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `src/farmbench/tools/registry/community.ts` `donate` product branch (`:1380-1515`) and `#disposeRefusedLotForDonation` (`:221-245`); `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` (`:39-75`); contrast `#sellPerennialFruitLot` (`:1192-1195`) and `registry/market-channels.ts:714-720`.
- Why it matters: the sale outlet refuses a pledged lot with `SALE_REQUIRES_LIEN_RELEASE`, but donation never calls `lienSaleGuard`. A pledged fruit lot can be given away (or a pledged refused lot destroyed at a loss) while it is collateral. The forced-sale outlet already refuses this, so outlets disagree.
- Exact fix: call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` in the donation product branch before transfer/disposal and return `SALE_REQUIRES_LIEN_RELEASE` with the guard's `enablingTool`; apply the same guard to processing disposal or document lender-approved disposal.
- Positive regression: pledge a lot, donate -> refusal, inventory unchanged.
- Negative regression: release the lien, donate -> `OK`, lot consumed once, no second posting.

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
- Symbols: `#nextWindowOpen` (`:1635-1646`, `nextOpenDay: startDay` at `:1643`); alerts `:1691`, `:1707`, `:1723-1728`.
- Why it matters: at day 10 inside 345-60 the prune alert says `nextOpenDay 345` although the tool works now; at day 120 inside 110-170 it says `nextOpenDay 110` (a past date). `careWindowData` already models `open ? null : startDay` (`registry/perennial-blocks.ts:129-133`).
- Exact fix: return `null`/current day and `nextOpenYearIndex = yearIndex` while open; align the alert type with `careWindowData`.
- Positive regression: day 10, prune -> `nextOpenDay` null/now.
- Negative regression: day 100 -> `nextOpenDay 345`, current year.

---

## L-02 - `recordBlockDiseasePressure` has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockDiseasePressure` (`:791-813`).
- Why it matters: grep over `src/farmbench` finds only the definition. Disease can only be inherited at establishment via `orchardReplantSuccessorPressure` (`:443-446`, `:825-852`), so the disease drag (`:1498-1500`), disease alert (`:1743-1761`) and replant pressure never accrue from play, although `lat.md/crops.md:103` describes it as persisting stand disease.
- Exact fix: call it from the stand-health/Night path, or remove it and correct the doc; add a 0..100 invariant if kept.
- Positive regression: force disease -> stamp persists, factor drops, disease alert appears.
- Negative regression: clean block -> undefined stamp, neutral factor, no alert.

---

## L-03 - `recordBlockSkippedYear` is exported with no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockSkippedYear` (`:860-902`); internal `#backfillSkippedYears` (`:938-965`).
- Why it matters: harvest backfills internally; the exported tool has no external caller, while `lat.md/crops.md:103` presents it as the skipped-year persistence path.
- Exact fix: call it from the skip path or delete the export and correct the doc.
- Positive regression: skip a bearing year -> marker persists and is excluded from the biennial mean.
- Negative regression: a second marker for the year is rejected; history stays <= 4.

---

## L-04 - `chillHours` in every perennial profile is dead data

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#PERENNIAL_PROFILES` (`:133`, `:117`, `:149`, `:165`, `:186`); no reader in `src/farmbench`; `get_perennial_profiles` does not expose it (`registry/perennial-blocks.ts:473-509`).
- Why it matters: grape advertises 700 chill hours, but the block path never reads it. `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`phenology.ts:134`) is a single 600-hour constant for annual stands with `vernalizationIncluded` (`:595-611`), not a per-crop block input. The number is invisible and unenforced.
- Exact fix: consume `profile.chillHours` in the block phenology/bearing path or remove it from every profile.
- Positive regression: a low-chill year lowers the block factor or defers bearing; normal chill is unchanged.
- Negative regression: removing the field changes no other profile's yield or establishment value.

---

## L-05 - No invariant ties a block to exactly one PERENNIAL structure

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#removeBlock` (`:1352-1364` now rejects a missing structure); `invariants-extra.ts` block validation (`:513-529`) and structure ids (`:197-203`).
- Why it matters: an orphan `PERENNIAL-<fieldId>` structure with no block, or a mismatched structure, is undetected. An orphan can be sold because the occupancy gate only looks for a live block (`registry/structures.ts:56-82`).
- Exact fix: add an invariant asserting block presence iff exactly one matching `PERENNIAL-<fieldId>` structure exists with matching acreage/crop metadata.
- Positive regression: remove a block -> both gone, invariant passes.
- Negative regression: delete only the structure -> invariant fails with a named field.

---

## L-06 - A paid prune suppresses later frost re-stamping for the rest of the crop year

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#pruneBlock` (`:557-560`); `#blockWinterInjuryPctForCold` (`:745`).
- Why it matters: pruning a previously injured block stamps `lastFrostInjuryYearIndex = yearIndex`; later cold in the same crop year cannot stamp, even a harder freeze.
- Exact fix: track the cleared stamp separately, or allow a new stamp when the new severity exceeds the cleared one.
- Positive regression: prune early, hard freeze later -> new injury stamped, factor drops.
- Negative regression: prune after a stamp -> injury cleared, factor recovers, no duplicate ledger move.

---

## L-07 - Harvest quality is applied to both quantity and grade price

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#harvestBlock` (`:1014-1033`).
- Why it matters: `qualityFactor` scales quantity (`:1014-1022`) and selects the grade whose factor scales price (`:1023-1030`); a 0.7 factor loses about 0.7 x 0.85 = 0.595. If only grade was intended, low-quality harvests are under-valued; if both, the compound is undocumented and uncalibrated.
- Exact fix: decide the model - quality only for grade/price, or document and calibrate the double application.
- Positive regression: US No. 2 value equals the grade factor times un-quality-adjusted quantity.
- Negative regression: US No. 1 value equals quantity x price with one quality multiplier.

---

## L-08 - Several block refusals lack reason, next bearing year or enabling tool

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#harvestBlock` (`:986-993` `NOT_BEARING`), `#establishBlock` (`:413-415`, `:419-424`), `registry/perennial-blocks.ts` harvest failure data (`:359-371`).
- Why it matters: `NOT_BEARING` returns only `{ fieldId }` with no age, first bearing year (already computed at `:1597-1601`) or enabling tool; establishment refusals are bare `PRECONDITION_FAILED`.
- Exact fix: add `reason`, `ageYears`, `nextHarvestYearIndex`/`enablingTool: 'get_perennial_status'` to `NOT_BEARING`, and `reason` + `enablingTool` to the establishment refusals.
- Positive regression: harvest a 1-year grape block -> `NOT_BEARING` with `nextHarvestYearIndex = establishedYearIndex + 2`.
- Negative regression: bearing harvest -> no refusal fields.

---

## L-09 - `sell_perennial_fruit` drops the enabling tool from a lien refusal

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#sellPerennialFruitLot` (`:1192-1195`); `registry/perennial-blocks.ts:390`; contrast `#removeBlock` (`:1365-1382`).
- Why it matters: `lienSaleGuard` returns `enablingTool` (`lender.ts:867-872`), but the sale result carries only the code and `{ lotId }`.
- Exact fix: propagate `reason` and `enablingTool` through the engine result and registry data.
- Positive regression: pledged sale -> refusal with the guard's enabling tool.
- Negative regression: released lien -> `OK`, lot consumed once.

---

## L-10 - `tool-catalog.md` still claims perennial order collisions that no longer exist

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `lat.md/tool-catalog.md:65`; orders `registry/perennial-blocks.ts:139`, `:239`, `:273`, `:335`, `:376`, `:395`, `:435`, `:459`, `:516`.
- Why it matters: the doc claims shared orders at 147-150.85 and 151-154; current perennial orders are 146.6-150.85 with no duplicate among registry files.
- Exact fix: update the doc to the current range and remove the collision claim, or renumber if a collision is reintroduced.
- Positive regression: an order-extraction script reports no perennial duplicate, matching the doc.
- Negative regression: a future reuse of an order restores the doc warning.

---

## L-11 - `frostHarvestGateForField` has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (`:779-811`); referenced only in comments at `weather.ts:1439`, `:1497`.
- Why it matters: `lat.md/crops.md:103` says it gives a pure block the same hardiness/protected-buffer frost verdict, but `harvest_perennial_block` goes straight to `harvestBlock`, and the annual harvest order calls `frostHarvestGate` with an explicit crop id (`registry-work-order-harvest.ts:535`, `:876`).
- Exact fix: call it from the block harvest path before minting, or remove it and the doc sentence.
- Positive regression: a forecast below grape hardiness on a block field triggers the same gate/warning as an annual grape stand.
- Negative regression: a warm forecast leaves harvest unaffected with `gated: false`.

---

## Prior findings disposition (preserved IDs, current status)

| Prior ID | Current status | Evidence |
|---|---|---|
| M-01 (prune season across New Year) | **Resolved** | `perennial-blocks.ts:367-396`, `:528-536`, `:1481-1487` |
| M-02 (nextOpenYearIndex one year too far) | **Partially resolved**: year index fixed (`:1641-1645`); false lateness remains (M-01), `nextOpenDay` stale while open (L-01) | `:1622-1646` |
| M-03 (thinning cost-only) | **Open** as M-03 | `:455`, `:1488-1491`, `:1014-1033` |
| M-04 (donation bypasses lien) | **Open** as M-04 | `community.ts:1380-1515` |
| L-01 (disease helper dead) | **Open** as L-02 | `perennial-blocks.ts:791-813` |
| L-02 (skip helper dead) | **Open** as L-03 | `:860-902` |
| L-03 (`isCatalogCropId` no caller) | **Resolved**: called by `findCropDefinition` | `catalog/crops.ts:240` |
| L-04 (removeBlock tolerates missing structure) | **Partially resolved**: missing structure rejected (`:1352-1364`); no block<->structure invariant (L-05) | `:1352-1364`; `invariants-extra.ts:513-529` |
| L-05 (frost re-stamp suppressed) | **Open** as L-06 | `:557-560`, `:745` |
| L-06 (order collisions) | **Resolved** in source; doc claim stale (L-10) | `perennial-blocks.ts:139-516`; `lat.md/tool-catalog.md:65` |
| L-07 (quality applied twice) | **Open** as L-07 | `:1014-1033` |
| L-08 (salvage undepreciated) | **Invalidated (still)**: PERENNIAL structures wear in the Night pass | `structure-wear-night.ts:15-53`; `machinery.ts:574-586` |
| NEW-01 (`chillHours` dead) | **Open** as L-04 | `perennial-blocks.ts:117-186` |
