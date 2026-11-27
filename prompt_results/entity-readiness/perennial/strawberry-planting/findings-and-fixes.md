# Findings and fixes - Strawberry planting (`strawberry`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

Severity scale: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable), Medium (partial mechanic, hidden state, agent friction), Low (localized doc/schema/helper drift).

## ST-01 - High - Provisional yield/price is a marker only, with no settlement haircut

**Evidence (source-verified).** FAST_BEARING_PERENNIAL_PROVISIONAL (perennial-blocks.ts:129-136) is registered in catalog/provisional.ts:900-908, and harvestBlock tags the FRUIT lot provisional (:514-527), but valueCents uses the full 14,000 lb/ac x 110¢/lb band (:493-512). The provisional register states no settlement path promotes the band to calibrated economics. The advisory-only status of the tag is confirmed.

**Exact fix.** Apply an explicit provisional discount or a calibration gate in harvestBlock (perennial-blocks.ts:510-512) and expose the tag in sellPerennialFruitLot data (:637-642) as already done; update catalog/provisional.ts:907 to match the chosen policy.

**Positive regression.** A calibrated variety-trial row exists and the lot settles at the calibrated band.

**Negative regression.** Before calibration a provisional lot cannot be reported as verified economics; tag survives into the sale result.

## ST-02 - High - Reported unit price and booked revenue can disagree

**Evidence (source-verified).** sellPerennialFruitLot computes a rounded unit price but posts lot.valueCents (perennial-blocks.ts:590-598); for strawberry lots with non-divisible value the disclosed price times quantity differs from cash.

**Exact fix.** Derive revenue from priceCentsPerUnit * lot.quantity in sellPerennialFruitLot (perennial-blocks.ts:590-598).

**Positive regression.** Exact division: disclosed price * quantity == posted cash.

**Negative regression.** Non-exact division: regression must assert the disclosed and posted figures agree.

## ST-03 - Medium - Duplicate harvest rejection code collapsed at the tool boundary

**Evidence (source-verified).** harvestBlock DUPLICATE_LOT (:485-488) is remapped to PRECONDITION_FAILED in the handler (tools/registry/perennial-blocks.ts:341-350).

**Exact fix.** Preserve DUPLICATE_LOT in harvest_perennial_block (tools/registry/perennial-blocks.ts:341-350).

**Positive regression.** Second same-year harvest returns DUPLICATE_LOT with no new lot.

**Negative regression.** Alias variants cannot bypass the same-year dedupe.

## ST-04 - Medium - Thinning alert never escalates to high severity

**Evidence (source-verified).** perennialBlockAlerts thinning branch caps severity at 'medium' even when >30 days late (perennial-blocks.ts:871), unlike pruning.

**Exact fix.** Align thinning severity in perennialBlockAlerts (perennial-blocks.ts:871).

**Positive regression.** Day 170 with lastThinYearIndex unset emits high severity.

**Negative regression.** Inside window day 120 emits low/medium and enablingTool thin_perennial_fruit.

## ST-05 - Low - Stale 'age-based salvage' documentation phrase remains

**Evidence (source-verified).** removeBlock has no age term (perennial-blocks.ts:668) and the tool says '(no age adjustment)' (:410), but lat.md/plan-prompts.md:43 still frames the age-based claim as a live flag.

**Exact fix.** Update lat.md/plan-prompts.md:43 to the current structure-resale basis.

**Positive regression.** Docs describe wear-based salvage only.

**Negative regression.** Source contains no age expression in salvage computation.
