# Findings and fixes - Strawberry planting (`strawberry`)

Ranked Critical / High / Medium / Low. No **Critical** finding was established from source: the core block loop exists, the in-year harvest/sale path is source-wired, rejections are non-destructive, and no money mint was found. All findings are **source-verified**; none is runtime-probed. Prior IDs are preserved where the root cause is shared, with current line numbers.

Counts: **Critical 0, High 1, Medium 5, Low 11**. ST-01 (provisional yield/price) remains an accepted, disclosed limitation, not a defect.

---

## H-01 - Provider-facing schemas for four block tools omit `field_id`

- Severity: **High**
- Evidence class: source-verified
- Symbols: `registry/perennial-blocks.ts#perennialBlockToolEntries` entries `prune_perennial_block` (`:238-271`), `harvest_perennial_block` (`:334-374`), `record_block_yield` (`:394-433`), `remove_perennial_block` (`:434-457`) declare no `inputSchema`; `tools/registry.ts#fallbackInputSchema` (`:390-421`) and `#mutationToolArgKeys` (`:347-372`); `#exportToolSchemas` (`:1052-1084`); `tools/input-schema-fallbacks.json` has no entry for these names.
- Why it matters: the mutation filter keeps only keys whose words appear in the tool name/description. None of these descriptions says "field", so `field_id`/`fieldId` is dropped although every handler reads it (`registry/perennial-blocks.ts:248`, `:345`, `:405`, `:445`). A schema-conformant provider cannot address the block for prune/harvest/record/remove - and for strawberry harvest is the in-year revenue path. `thin_perennial_fruit` is unaffected (hand-written schema, `:281-308`).
- Exact fix: add explicit `inputSchema` to each of the four entries (mirroring `thin_perennial_fruit`) and add `['fieldId','field_id']` to `REQUIRED_TOOL_ARGS`.
- Positive regression: each exported schema contains `field_id` (and `fieldId` via alias expansion); a valid field call reaches the handler.
- Negative regression: a call without a field argument is rejected with `VALIDATION_ERROR` and `/field_id`, not `UNKNOWN_FIELD`.

---

## M-01 - Care-window alerts report false lateness and inflate severity

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `#daysPastWindow` (`:1622-1628`); `#perennialBlockAlerts` prune (`:1679-1702`, severity `:1696`) and thin (`:1703-1718`, severity `:1712`).
- Why it matters: for a plain window, a pre-start day returns `365 - endDay + day` (`:1625`), so at day 50 the 90-150 thin window is reported 265 days late with severity `medium` although it has not opened. For the wrap prune window the arithmetic counts a window that closed before the block existed (a day-200 block is told its 340-60 prune is 140 days late).
- Exact fix: return 0 for `day < startDay` when `startDay <= endDay`; count lateness only for windows the block was alive for.
- Positive regression: day 50, thin 90-150 -> `late = 0`, severity `low`, `nextOpenDay 90`, current year.
- Negative regression: day 160 -> `late = 10`; day 181 -> `late = 31`, severity `medium`; a day-200-established block gets no false prune lateness.

---

## M-02 - Block-card `nextTool` names an action outside its window

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `#perennialBlockView` (`:1528-1603`), `nextTool` (`:1581-1596`).
- Why it matters: it names prune/thin whenever the season's work is missing, without checking windows. For strawberry the thin window (90-150) is the only in-run one, so following a day-30 `thin_perennial_fruit` hint yields a guaranteed `PRECONDITION_FAILED` and can waste the agent's window budget.
- Exact fix: use `inWindow` and return `end_day` while closed; name prune/thin only while open.
- Positive regression: day 30 -> `end_day` (or prune if the dormant window is open and unpruned).
- Negative regression: day 120 with prune done -> thin.

---

## M-03 - Thinning at the target crop load is a paid no-op

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `#establishBlock` (`:455`), `#thinFruit` (`:567-610`), `#perennialBlockFactor` (`:1488-1491`), `#harvestBlock` (`:1014-1033`), `#perennialBlockAlerts` thin (`:1703-1718`).
- Why it matters: the factor only penalizes `load > target` (strawberry 75, `:193`); load at/below target gets no benefit and harvest quantity does not rise with load. Establishment seeds the target, yet the yearly thin alert and the 18,000c/acre charge (`:196`) remain - and for the one-year entity that charge lands directly on the only in-run harvest margin.
- Exact fix: either make load a real trade-off in `harvestBlock`, or stop charging at/below target and suppress the alert unless `cropLoadPct > targetCropLoadPct`.
- Positive regression: overload then thin to target -> factor recovers measurably.
- Negative regression: load at target -> no alert, no charge, factor unchanged.

---

## M-04 - Donation (and refused-lot disposal) bypasses the lien gate

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `registry/community.ts` `donate` product branch (`:1380-1515`) and `#disposeRefusedLotForDonation` (`:221-245`); `registry/value-added-processing.ts#disposeRefusedLotForProcessing` (`:39-75`); contrast `#sellPerennialFruitLot` (`:1192-1195`) and `registry/market-channels.ts:714-720`.
- Why it matters: sale refuses a pledged lot, but donation never calls `lienSaleGuard`; pledged fruit can be given away (or a pledged refused lot destroyed) while it is collateral. The forced-sale outlet refuses this.
- Exact fix: call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` before donation transfer/disposal and return `SALE_REQUIRES_LIEN_RELEASE` with the guard's `enablingTool`; do the same for processing disposal or document lender-approved disposal.
- Positive regression: pledged donation -> refusal, inventory unchanged.
- Negative regression: released lien -> `OK`, lot consumed once.

---

## M-05 - Structures NAV bucket carries the full basis while removal credits worn resale

- Severity: **Medium**
- Evidence class: source-verified
- Symbols: `scoring.ts#collectRawSums` (`:824-830`), `#structureNavBasisCents` (`:453-460`), `#structureWriteDownCents` (`:462-481`), `#environmentalQualityBreakdown` (`:607-611`), `#computeNav` (`:1063-1069`); `perennial-blocks.ts#removeBlock` (`:1386`).
- Why it matters: the structures bucket is priced at `fullResaleValueCents` when stamped, while removal credits worn `resaleValueCents`; the difference is published in the separate `environmentalQuality` bucket. Total NAV reconciles, but a consumer of the structures component alone sees an undepreciated block value while the status reports worn salvage. This is the NAV/salvage basis gap named in the prompt, confirmed at bucket level.
- Exact fix: price the structures bucket at condition-adjusted `resaleValueCents` (or publish the write-down inside the structures bucket) so the component equals the removal/sale quote; keep `computeNav().total` unchanged.
- Positive regression: after 30 days of wear, `breakdown.structures` for the block equals `resaleValueCents` and `removeBlock` salvage.
- Negative regression: total NAV is unchanged before/after the fix on a fixed state (the write-down moves buckets, not totals).

---

## L-01 - Alert `nextOpenDay` is stale while the window is open

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#nextWindowOpen` (`:1635-1646`, `:1643`); alerts `:1691`, `:1707`, `:1723-1728`.
- Why it matters: at day 10 inside 340-60 the prune alert says `nextOpenDay 340` although the tool works now; at day 100 inside 90-150 it says `nextOpenDay 90`. `careWindowData` already models `open ? null : startDay` (`registry/perennial-blocks.ts:129-133`).
- Exact fix: return `null`/current day and current year index while open.
- Positive regression: day 10 -> `nextOpenDay` null/now.
- Negative regression: day 200 -> `nextOpenDay 340`, current year.

---

## L-02 - `recordBlockDiseasePressure` has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockDiseasePressure` (`:791-813`).
- Why it matters: only the definition is reachable by grep; disease is inherited only at establishment (`:443-446`, `:825-852`), so the disease drag (`:1498-1500`), alert (`:1743-1761`) and replant pressure never accrue from play, though `lat.md/crops.md:103` describes it as persisting stand disease.
- Exact fix: call it from the stand-health/Night path or remove it and correct the doc; add a 0..100 invariant if kept.
- Positive regression: forced disease -> stamp persists, factor drops, alert appears.
- Negative regression: clean block -> undefined stamp, neutral factor, no alert.

---

## L-03 - `recordBlockSkippedYear` is exported with no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockSkippedYear` (`:860-902`); `#backfillSkippedYears` (`:938-965`).
- Why it matters: the export has no external caller while `lat.md/crops.md:103` presents it as the skipped-year persistence path.
- Exact fix: call it from the skip path or delete the export and correct the doc.
- Positive regression: skipped bearing year -> marker persists, excluded from the biennial mean.
- Negative regression: second marker rejected; history <= 4.

---

## L-04 - `chillHours` in every perennial profile is dead data

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#PERENNIAL_PROFILES` (`:186`, `:117`, `:133`, `:149`, `:165`); no reader in `src/farmbench`; not exposed by `get_perennial_profiles` (`registry/perennial-blocks.ts:473-509`).
- Why it matters: strawberry advertises 400 chill hours, but the block path never reads it. `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`phenology.ts:134`) is a single 600-hour annual-stand constant (`:595-611`), not a per-crop block input.
- Exact fix: consume `profile.chillHours` in the block phenology/bearing path or remove it from every profile.
- Positive regression: low-chill year lowers the factor or defers bearing; normal chill unchanged.
- Negative regression: removing it changes no other profile's yield or establishment value.

---

## L-05 - No invariant ties a block to exactly one PERENNIAL structure

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#removeBlock` (`:1352-1364` rejects a missing structure); `invariants-extra.ts:513-529`, `:197-203`.
- Why it matters: an orphan or mismatched PERENNIAL structure is undetected; an orphan can be sold because the occupancy gate only looks for a live block (`registry/structures.ts:56-82`).
- Exact fix: assert block presence iff exactly one matching PERENNIAL structure exists.
- Positive regression: remove block -> both gone, invariant passes.
- Negative regression: delete only the structure -> invariant fails with a named field.

---

## L-06 - A paid prune suppresses later frost re-stamping for the rest of the crop year

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#pruneBlock` (`:557-560`); `#blockWinterInjuryPctForCold` (`:745`).
- Why it matters: pruning a previously injured block stamps the current year; later cold cannot stamp, even a harder freeze.
- Exact fix: track the cleared stamp separately or allow a new stamp when severity exceeds the cleared one.
- Positive regression: prune early, hard freeze later -> new injury stamped, factor drops.
- Negative regression: prune after a stamp -> cleared, factor recovers, no duplicate ledger move.

---

## L-07 - Harvest quality is applied to both quantity and grade price

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#harvestBlock` (`:1014-1033`).
- Why it matters: `qualityFactor` scales quantity and selects the grade whose factor scales price; a 0.7 factor loses about 0.595. If only grade was intended, low-quality harvests are under-valued; if both, the compound is undocumented and uncalibrated.
- Exact fix: decide the model - quality only for grade/price, or document and calibrate the double application.
- Positive regression: US No. 2 value equals grade factor times un-quality-adjusted quantity.
- Negative regression: US No. 1 value equals quantity x price with one quality multiplier.

---

## L-08 - Several block refusals lack reason, next bearing year or enabling tool

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#harvestBlock` (`:986-993` `NOT_BEARING`), `#establishBlock` (`:413-415`, `:419-424`), `registry/perennial-blocks.ts:359-371`.
- Why it matters: `NOT_BEARING` returns only `{ fieldId }` with no age, first bearing year (computed at `:1597-1601`) or enabling tool; establishment refusals are bare `PRECONDITION_FAILED`. For strawberry the only common NOT_BEARING case is the establishment day.
- Exact fix: add `reason`, `ageYears`, `nextHarvestYearIndex`/`enablingTool` to `NOT_BEARING`, and `reason` + `enablingTool` to establishment refusals.
- Positive regression: harvest on the establishment day -> `NOT_BEARING` with `nextHarvestYearIndex` and a next-day/enabling hint.
- Negative regression: a post-establishment harvest -> no refusal fields.

---

## L-09 - `sell_perennial_fruit` drops the enabling tool from a lien refusal

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `#sellPerennialFruitLot` (`:1192-1195`); `registry/perennial-blocks.ts:390`; contrast `#removeBlock` (`:1365-1382`).
- Why it matters: `lienSaleGuard` returns `enablingTool` (`lender.ts:867-872`), but the sale result carries only the code and `{ lotId }`.
- Exact fix: propagate `reason` and `enablingTool`.
- Positive regression: pledged sale -> refusal with the guard's enabling tool.
- Negative regression: released lien -> `OK`, lot consumed once.

---

## L-10 - `tool-catalog.md` still claims perennial order collisions that no longer exist

- Severity: **Low**
- Evidence class: source-verified
- Symbols: `lat.md/tool-catalog.md:65`; current orders `registry/perennial-blocks.ts:139`, `:239`, `:273`, `:335`, `:376`, `:395`, `:435`, `:459`, `:516`.
- Why it matters: the doc claims shared orders at 147-150.85 and 151-154; current perennial orders are 146.6-150.85 with no duplicate among registry files.
- Exact fix: update the doc range and remove the collision claim (or renumber if reintroduced).
- Positive regression: order-extraction reports no perennial duplicate, matching the doc.
- Negative regression: a future reuse restores the warning.

---

## L-11 - `frostHarvestGateForField` has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `water-operations.ts#frostHarvestGateForField` (`:779-811`); only comments reference it (`weather.ts:1439`, `:1497`).
- Why it matters: `lat.md/crops.md:103` says it gives a pure block the same hardiness/protected-buffer frost verdict, but `harvest_perennial_block` goes straight to `harvestBlock`, and the annual harvest order calls `frostHarvestGate` with an explicit crop id (`registry-work-order-harvest.ts:535`, `:876`). For the one-year entity an in-harvest frost warning would actually be reachable.
- Exact fix: call it from the block harvest path before minting, or remove it and the doc sentence.
- Positive regression: forecast below strawberry hardiness (-1 C) on a block field triggers the same gate/warning as an annual stand.
- Negative regression: warm forecast -> unaffected, `gated: false`.

---

## Prior findings disposition (preserved IDs, current status)

| Prior ID | Current status | Evidence |
|---|---|---|
| ST-01 (provisional yield/price unverified) | **Open by design / disclosed, not a defect**: 50% haircut + lot marker + profile disclosure | `perennial-blocks.ts:207-214`, `:1060-1085`; `registry/perennial-blocks.ts:499-501`; `source-register.ts:1423-1442` |
| ST-F1 (score validation/clamp) | **Resolved** | `recordBlockYield:660`, `:682`; `registry/perennial-blocks.ts:407-418` |
| ST-F2 (age-based description/resale credit) | **Resolved**: "no age adjustment"; removal credits resale | `registry/perennial-blocks.ts:441-442`; `perennial-blocks.ts:1386` |
| ST-F3 (provisional tag harvest -> sale) | **Resolved**: lot fields and sale echo | `perennial-blocks.ts:1078-1085`, `:1244-1255` |
| ST-F4 (`crop_id` alias, owner-hour disclosure, frost exposure) | **Resolved** | `registry/perennial-blocks.ts:203`, `:89-107`; `water-rights.ts:1207`, `:1224` |
| NAV/salvage basis gap | **Open/confirmed at bucket level** as M-05 | `scoring.ts:453-481`, `:607-611`, `:824-830`; `perennial-blocks.ts:1386` |
| Prior M-03 (thinning cost-only) | **Open** as M-03 | `:455`, `:1488-1491`, `:1014-1033` |
| Prior M-04 (donation lien) | **Open** as M-04 | `community.ts:1380-1515` |
| Prior L-04 (removeBlock missing structure) | **Partially resolved**: rejected (`:1352-1364`); no linkage invariant (L-05) | `invariants-extra.ts:513-529` |
| Prior L-08 (salvage undepreciated) | **Invalidated**: PERENNIAL structures wear at Night | `structure-wear-night.ts:15-53`; `machinery.ts:574-586` |
