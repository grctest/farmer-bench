# Findings and fixes — The flower value-added farmer (bouquets, wreaths, dried stems)

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`**; opening scenario **`standard`**; horizon **365 days / 1460 ticks**. No probe or live provider (no authorization) — runtime **not runtime-probed**. Labels: **source-verified**, **committed-artifact**, **historical**. Economics separate and **not verifiable**. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **AUD-03 — FIXED.** `sell_direct` calls `buyerStandingBlock(state, channelId)` before pricing (`tools/registry/market-channels.ts:359-370`). Do not re-report.
- Prompt premise (no flower enterprise / no flower value-added products) is false in current source — see AUD-01.

## AUD-01 — High — stale premise, not a source defect

**source-verified.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), `flower-contract.ts`, `markets.json` `florist_direct`, and value-added lines `bouquet`/`wreath`/`dried_flowers` (`engine/value-added-processing.ts:146-190`) confirm the enterprise; `CHANGELOG.md:7` records it (**committed-artifact**). Prior reports are **historical**.

**Fix (exact symbol):** regenerate the premise of `prompts/scenario-prompts/92-99-*.md` (out of scope here). **Positive:** source scan resolves every cited flower/VA symbol. **Negative:** pre-flower commit resolves none.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1338-1372`) and `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595`) have no flower branch/key, so raw-stem supply quality under heat is only generically modeled.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive:** hot bloom lowers raw-stem grade. **Negative:** unchanged.

## VA-04 — Medium — no packaging state or action

**source-verified.** Finished goods are minted as `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` kg lots (`value-added-processing.ts:141-190,750-785`). There is no packaging state field, action or NAV bucket. Shelf life is carried only by `advanceProcessingNight` (`:818`) and `SHELF_LIFE_SPOILAGE_SHARE` (`:283`). The persona's packaging step has no live state effect.

**Fix (exact symbol):** add a `packagingState` field and a grade-preserving packaging cost in `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, exposed through `tools/registry/value-added-processing.ts#valueAddedToolEntries`. **Positive:** a packaged bouquet retains grade longer and posts a packaging charge. **Negative:** packaged and unpackaged batches have identical shelf life/cash.

## VA-05 — Medium — no flower finished-good lineage view

**source-verified.** `get_lot_provenance` (`tools/registry/quotes.ts:557-590`) is generic: it returns `traceabilityLotId(lot)` and `sourceLotId: lot.seedLotId ?? null`. Finished lots carry `processedFromLotId` (`value-added-processing.ts:765`), which this readout does not resolve into a raw `bunch` lot or vase-life snapshot.

**Fix (exact symbol):** add a flower finished-good lineage branch in `src/farmbench/tools/registry/quotes.ts#getLotProvenance` resolving `processed_*` → raw `bunch` via `processedFromLotId`. **Positive:** a spoiled bouquet traces to its raw bunch lot in one read. **Negative:** no raw-stem lineage reported.

## VA-06 — Medium — finished-good prices are provisional in-code, not catalog rows

**source-verified / committed-artifact.** `PROCESSING_LINES.salePriceCentsPerKg` is an in-code provisional register; the module comment (`value-added-processing.ts:37-41`) states the product catalog has no `processed_*` rows, and a catalog scan confirms none. Flower finished-good prices are therefore not a catalog-backed authority, so catalog edits cannot reprice bouquets/wreaths/dried stems.

**Fix (exact symbol):** add `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` rows to `src/farmbench/catalog/data/products/` and resolve `finishedGoodPriceCentsPerKg` (`engine/value-added-processing.ts:195`) from the catalog. **Positive:** a catalog price edit changes realized finished-good cash. **Negative:** price is unchanged, proving the in-code register is authoritative.
