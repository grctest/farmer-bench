# Findings and fixes — Cherry orchard (`cherry`)

Full rewrite against current source (HEAD `b170effb`). Open findings re-verified by direct read; resolved items listed at the end. Ranked by severity; every finding has an exact file/symbol fix and positive/negative regressions.

Persona: seed 1001, ruleset `standard`, canonical opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/`; **committed-artifact** = dated doc/prior-pack claim; **runtime-probed = none**.

## CH-01 — High — Five-year bearing gate makes in-year cherry income impossible
**source-verified.** `PERENNIAL_PROFILES.cherry.bearingAgeYears = 5` (`perennial-blocks.ts:92`) and `harvestBlock` rejects while `clock.yearIndex − establishedYearIndex + 1 < 5` (`:476-477`). With the canonical opening a year-0 block is juvenile throughout the 365-day horizon; bearing arrives in year index 4 — several crop years beyond a scored run. Committed-artifact: `get_perennial_profiles.noMonetizationPath` (`:495`) and `paybackBeyondHorizon` warning (`:556-572`) disclose the constraint. Source-derived arithmetic, not a runtime claim.
**Fix:** No engine fix; retain gate and pre-commitment disclosures. Classify cherry as a capital/NAV play.
**Positive:** At year index 4, `harvestBlock` passes the gate and mints `FRUIT-<fieldId>-4`.
**Negative:** At year index 0–3, `harvestBlock` returns `NOT_BEARING`, inventory unchanged.

## CH-02 — Medium — Disclosed unit price and booked revenue can disagree
**source-verified.** `sellPerennialFruitLot` computes `priceCentsPerUnit = Math.round(lot.valueCents / lot.quantity)` (`:590`) but posts `revenueCents = lot.valueCents` (`:598`). For a non-divisible cherry lot, disclosed price × quantity differs from posted cash; cash still equals the single book value, so this is reporting mismatch, not a mint.
**Fix:** Settle from `priceCentsPerUnit * lot.quantity` and persist that unit price on the lot at harvest (`perennial-blocks.ts:590-598`).
**Positive:** Divisible value: disclosed × quantity == posted revenue. **Negative:** Non-divisible: assert equality; no double posting.

## CH-03 — Medium — Duplicate harvest code collapsed at the tool boundary
**source-verified.** `harvestBlock` returns `DUPLICATE_LOT` (`:485-488`), but `harvest_perennial_block` remaps it to `PRECONDITION_FAILED` with only a `reason` field (`tools/registry/perennial-blocks.ts:359-371`). The specific recovery code is lost to the agent.
**Fix:** Preserve `DUPLICATE_LOT` in the invoke result and document recovery (next year or `remove_perennial_block`).
**Positive:** Second same-year harvest returns `DUPLICATE_LOT`, no second lot/ledger entry. **Negative:** Alias variants cannot bypass dedupe.

## CH-04 — Medium — Thinning alert never escalates to high severity
**source-verified.** `perennialBlockAlerts` sets prune severity `late > 30 ? 'high' : 'medium'` (`:856`) but thin severity `late > 30 ? 'medium' : 'low'` (`:871`). A cherry block past day 165 by >30 days still emits only `medium`.
**Fix:** Align the thinning branch with the prune rule (`perennial-blocks.ts:863-876`).
**Positive:** Day 200 with thinning overdue emits `high` `perennial:thin:<fieldId>` with `enablingTool = thin_perennial_fruit`. **Negative:** Inside the window emits only `low`/`medium`.

## CH-06 — Medium — NAV carries full basis while removal credits depreciated resale
**source-verified.** `structureNavBasisCents` prices a structure from `fullResaleValueCents` when present (`engine/scoring.ts:276-298`, stamped in `machinery.ts:436-445`), so a fresh cherry block contributes ~2,000,000¢/ac undepreciated. `removeBlock:668` credits the current `resaleValueCents`, which decays on nightly wear (`finance/household-night.ts:25-33`). One-shot each; no double posting.
**Fix:** Document the NAV-versus-salvage gap in `get_perennial_status` (`tools/registry/perennial-blocks.ts:515-589`) rather than changing settlement semantics.
**Positive:** Fresh block: salvage equals full basis; one equipment/cash posting. **Negative:** After wear: salvage below full basis, NAV still full; no double posting.

## CH-05 — Low — Stale 'age-based salvage' phrase in the design note
**source-verified + committed-artifact.** `removeBlock` has no age term (`:668`); tool description says 'no age adjustment' (`tools/registry/perennial-blocks.ts:442`). A stale note in `lat.md/plan-prompts.md` still frames the age-based claim as live.
**Fix:** Update that doc note to state salvage is structure-resale based (wear/condition, no age term). No code change.
**Positive:** Doc audit finds no non-test doc asserting age-based salvage. **Negative:** No age expression in `removeBlock`/`perennialBlockValueCents`.

## Resolved (do not re-report as open)

- **CH-F1** score validated at tool boundary (`:407-418`) and engine clamp (`:453`) — source-verified.
- **CH-F2** tool description corrected to 'no age adjustment' (`:442`); `removeBlock:668` credits resale — source-verified.
- **CH-F3** block age/load/next-tool live via `perennialBlockView:754-790` and `observe-views.ts:2666` — source-verified.
- **CH-F4** `crop_id` alias handled (`tools/registry/perennial-blocks.ts:203`) and owner-hour gap disclosed (`:89-107`) — source-verified.
