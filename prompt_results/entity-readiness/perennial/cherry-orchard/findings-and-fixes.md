# Findings and fixes - Cherry orchard (`cherry`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

Severity scale: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable), Medium (partial mechanic, hidden state, agent friction), Low (localized doc/schema/helper drift).

## CH-01 - High - Five-year bearing gate makes any in-year cherry income impossible

**Evidence (source-verified).** PERENNIAL_PROFILES.cherry.bearingAgeYears = 5 (perennial-blocks.ts:92) and harvestBlock age gate rejects age < bearingAgeYears (perennial-blocks.ts:476-477). With the canonical opening a block established in year index 0 has age 1 during the 365-day horizon, so age reaches 5 only at year index 4 - four crop years beyond a single scored run. No cherry sale can occur in the horizon; this is source-derived arithmetic, not a runtime claim.

**Exact fix.** No engine fix required; keep the disclosure in get_perennial_profiles.noMonetizationPath (tools/registry/perennial-blocks.ts:462) and get_perennial_status.warning (:533-537). Any scorecard must classify cherry as a capital/NAV play, not in-year revenue.

**Positive regression.** Probe age gate at year index 4: harvestBlock returns OK and mints FRUIT-<fieldId>-4.

**Negative regression.** Probe at year index 0-3: harvestBlock returns NOT_BEARING and inventory is unchanged.

## CH-02 - High - Reported unit price and booked revenue can disagree

**Evidence (source-verified).** sellPerennialFruitLot computes priceCentsPerUnit = Math.round(lot.valueCents / lot.quantity) but books revenueCents = lot.valueCents (perennial-blocks.ts:590-598). For a cherry lot whose valueCents is not divisible by quantity the disclosed price times quantity is not the posted cash.

**Exact fix.** In sellPerennialFruitLot (perennial-blocks.ts:590-598) derive revenue from priceCentsPerUnit * lot.quantity or persist the per-unit price on the lot at harvest and settle from it.

**Positive regression.** Lot value/quantity exact: disclosed price * quantity == posted revenue.

**Negative regression.** Lot value/quantity non-integer: current code posts valueCents while disclosing a rounded unit price; regression must assert equality.

## CH-03 - Medium - Duplicate harvest rejection loses its specific code at the tool boundary

**Evidence (source-verified).** harvestBlock returns DUPLICATE_LOT (perennial-blocks.ts:485-488) but the harvest_perennial_block handler collapses it to PRECONDITION_FAILED with only a reason field (tools/registry/perennial-blocks.ts:341-350).

**Exact fix.** Preserve the DUPLICATE_LOT code in the harvest_perennial_block invoke result (tools/registry/perennial-blocks.ts:341-350) and document the recovery path (next year or removeBlock).

**Positive regression.** Second same-year harvest returns DUPLICATE_LOT and no second lot/cash.

**Negative regression.** Guard test: a caller cannot obtain a second FRUIT lot in the same year by retrying with a different alias.

## CH-04 - Medium - Thinning alert never escalates to high severity

**Evidence (source-verified).** perennialBlockAlerts sets prune severity late>30 ? 'high' : 'medium' but thin severity late>30 ? 'medium' : 'low' (perennial-blocks.ts:855-871). A cherry block past day 165 by more than 30 days still emits only 'medium'.

**Exact fix.** Align thinning severity with the prune rule in perennialBlockAlerts (perennial-blocks.ts:871) so severe lateness is 'high'.

**Positive regression.** Day 200 on a cherry block with lastThinYearIndex set emits a high-severity perennial:thin alert.

**Negative regression.** Inside window day 130 emits low/medium only and enablingTool = thin_perennial_fruit.

## CH-05 - Low - Stale 'age-based salvage' documentation phrase remains

**Evidence (source-verified).** Source has no age term in removal: salvageValueCents = structure.resaleValueCents (perennial-blocks.ts:668) and the current tool description explicitly says '(no age adjustment)' (tools/registry/perennial-blocks.ts:410). However lat.md/plan-prompts.md:43 still describes 'the tool description's age-based salvage claim' as a flagged defect; that note is now historical.

**Exact fix.** Update lat.md/plan-prompts.md:43 to state that removeBlock salvage is structure-resale based (wear/condition, no age term) and that the tool description was corrected.

**Positive regression.** Doc audit: no non-test doc asserts an age-based salvage formula.

**Negative regression.** Source audit: no age expression appears in removeBlock or perennialBlockValueCents.

## CH-06 - Medium - NAV carries undepreciated basis while removal credits depreciated resale

**Evidence (source-verified).** computeNav prices structures from fullResaleValueCents when present (scoring.ts:276-298), stamped on first nightly wear (machinery.ts:433-445; household-night.ts:14-32), so the cherry block contributes ~2,000,000¢/ac undepreciated. removeBlock credits current resaleValueCents (perennial-blocks.ts:668), which decays 0.5 condition per 30-day tick. A held block therefore realises less cash than its NAV contribution.

**Exact fix.** Document the NAV-versus-salvage gap in get_perennial_status (tools/registry/perennial-blocks.ts:510-537) rather than changing single-posting semantics.

**Positive regression.** Fresh block: salvage == full basis; no duplicate ledger entry.

**Negative regression.** After wear: salvage < full basis and exactly one equipment/cash posting on removal.
