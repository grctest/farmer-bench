# Findings and fixes - Cherry orchard (`cherry`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper, constant, state field or notice with no live caller is **not** an implemented loop.

Severity scale: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## CH-01 - High - Five-year bearing gate makes any in-year cherry income impossible

**Evidence (source-verified).** `PERENNIAL_PROFILES.cherry.bearingAgeYears = 5` (`perennial-blocks.ts:92`) and `harvestBlock` rejects when `clock.yearIndex - establishedYearIndex + 1 < 5` (`:476-477`). With the canonical opening a block established in year index 0 is age 1 during the 365-day horizon, so bearing arrives in year index 4 - three to four crop years beyond a single scored run. This is source-derived arithmetic, not a runtime claim.

**Evidence (committed-artifact).** `get_perennial_profiles.noMonetizationPath` is true for `bearingAgeYears > 1` (`tools/registry/perennial-blocks.ts:474`) and `get_perennial_status` publishes a `paybackBeyondHorizon` warning (`:533-549`), so the engine discloses the constraint.

**Exact fix.** No engine fix: retain the gate and the pre-commitment disclosures. Any scorecard must classify cherry as a capital/NAV play, never as in-year revenue.

**Positive regression.** Source probe at year index 4: `harvestBlock` passes the age gate and mints `FRUIT-<fieldId>-4`.

**Negative regression.** Source probe at year index 0-3: `harvestBlock` returns `NOT_BEARING` and inventory is unchanged.

## CH-02 - Medium - Disclosed unit price and booked revenue can disagree

**Evidence (source-verified).** `sellPerennialFruitLot` computes `priceCentsPerUnit = Math.round(lot.valueCents / lot.quantity)` (`:590`) but posts `revenueCents = lot.valueCents` (`:598`). For a cherry lot whose book value is not divisible by quantity, disclosed price x quantity differs from posted cash. Cash still equals the single book value, so this is a reporting mismatch, not a mint.

**Exact fix.** In `sellPerennialFruitLot` (`perennial-blocks.ts:590-598`) settle from `priceCentsPerUnit * lot.quantity` and persist that unit price on the lot at harvest, so the disclosed price and ledger agree.

**Positive regression.** Lot value divisible by quantity: disclosed price x quantity == posted revenue.

**Negative regression.** Non-divisible value: regression must assert equality between disclosed and posted figures; cash postings remain single.

## CH-03 - Medium - Duplicate harvest rejection loses its specific code at the tool boundary

**Evidence (source-verified).** `harvestBlock` returns `DUPLICATE_LOT` (`perennial-blocks.ts:485-488`), but the `harvest_perennial_block` handler remaps it to `PRECONDITION_FAILED` with only a `reason` field (`tools/registry/perennial-blocks.ts:341-350`). The specific recovery code is lost to the agent.

**Exact fix.** Preserve `DUPLICATE_LOT` in the invoke result (`tools/registry/perennial-blocks.ts:339-351`) and document recovery as next year or `remove_perennial_block`.

**Positive regression.** Second same-year harvest returns `DUPLICATE_LOT` with no second lot, no ledger entry.

**Negative regression.** Alias variants (`fieldId`/`field_id`) cannot bypass the same-year dedupe.

## CH-04 - Medium - Thinning alert never escalates to high severity

**Evidence (source-verified).** `perennialBlockAlerts` sets prune severity `late > 30 ? high : medium` (`:856`) but thin severity `late > 30 ? medium : low` (`:871`). A cherry block past day 165 by more than 30 days still emits only `medium`, unlike pruning.

**Exact fix.** Align the thinning branch with the prune rule in `perennialBlockAlerts` (`perennial-blocks.ts:863-876`) so severe lateness is `high`.

**Positive regression.** Day 200 on a cherry block with `lastThinYearIndex` set emits a `high` `perennial:thin` alert with `enablingTool = thin_perennial_fruit`.

**Negative regression.** Inside the window (day 130) emits only `low`/`medium` and never claims lateness.

## CH-05 - Low - Stale 'age-based salvage' phrase remains in the design note

**Evidence (source-verified).** `removeBlock` has no age term: `salvageValueCents = structure?.resaleValueCents ?? 0` (`:668`), and the tool description says "no age adjustment" (`tools/registry/perennial-blocks.ts:422`).

**Evidence (committed-artifact).** `lat.md/plan-prompts.md:43` still describes "the tool description's age-based salvage claim" as a flagged defect. That note is now historical; the code-side claim is fixed.

**Exact fix.** Update `lat.md/plan-prompts.md:43` to state salvage is structure-resale based (wear/condition, no age term) and that the tool description was corrected.

**Positive regression.** Doc audit: no non-test doc asserts an age-based salvage formula.

**Negative regression.** Source audit: no age expression appears in `removeBlock` or `perennialBlockValueCents` (`:184-197`).

## CH-06 - Medium - NAV carries undepreciated basis while removal credits depreciated resale

**Evidence (source-verified).** `structureNavBasisCents` prices a structure from `fullResaleValueCents` when present (`engine/scoring.ts:276-298`), stamped at first wear (`engine/machinery.ts:436-445`), so a fresh cherry block contributes about 2,000,000¢/ac undepreciated. `removeBlock:668` credits the current `resaleValueCents`, which decays 0.5 condition per nightly tick (`engine/finance/household-night.ts:28`).

**Exact fix.** Document the NAV-versus-salvage gap in `get_perennial_status` (`tools/registry/perennial-blocks.ts:502-563`) rather than changing single-posting semantics.

**Positive regression.** Fresh block: salvage equals full basis; exactly one equipment/cash posting on removal.

**Negative regression.** After wear: salvage is below full basis and NAV still uses the full basis; no double posting.

## Previously flagged items now fixed (do not re-report as open gaps)

These are **committed-artifact** dated claims cross-checked against current source; they are listed so the re-audit does not re-litigate resolved work.

- **CH-F1** Advisory `record_block_yield` score is now validated to a finite 0-1 value at the tool boundary (`tools/registry/perennial-blocks.ts:387-398`, commit `d65e9624`, Nov 28) - **source-verified**, recent fix.
- **CH-F2** The tool description no longer claims age-based salvage: `remove_perennial_block` says "no age adjustment" (`tools/registry/perennial-blocks.ts:422`) and `removeBlock:668` credits `structure.resaleValueCents` - **source-verified** code fix; only the `lat.md/plan-prompts.md:43` note remains stale.
- **CH-F3** Block age/load/next-tool are live in field status (`observability.ts:513-522`; `observe-alerts.ts:2082-2097`) - **source-verified**, no longer a dead display helper.
