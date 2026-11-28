# Entity readiness — Cheese processing line

**Overall verdict: Partially functional.** Technical support: source-present and reachable end to end for a farm that can source the milk raw lot; the previously reported build/lien/duplicate/spoilage/status defects are fixed (see below). Economic result: **Not demonstrated** — 8,500¢/kg is a provisional register price, not a proven realised price; capital payback and a fixed-seed 365-day profit are unproven by source alone.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live model provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; no result below is `runtime-probed`.

Evidence labels: **source-verified** (read directly from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated doc/test, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit material; may preserve finding IDs but cannot establish current status). A source-only audit can establish a defect or an impossibility; it cannot claim dispatcher success.

## Persona / evidence basis

Fixed seed `3` (documentation only), `standard` ruleset, canonical opening scenario, 365-day horizon. Source-first findings were formed from `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` plus root `README.md`/`CHANGELOG.md`, then verified directly against current `src/farmbench`. `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` were used as the implementation map. No `plans/`, `deferred/`, `bun test`, full check chain or live provider was used. Runtime behavior is **not re-probed** (no operator authorization).

## Entity facts (source-verified)

`PROCESSING_LINES.cheese` (`engine/value-added-processing.ts:44-185`): 9,000,000¢ capital, 120 kg/day, 0.11 yield, 60-day shelf life, 8,500¢/kg register price, `artisan` grade, raw family milk. `MAX_PROCESSING_LINES = 6`, `MAX_PROCESSING_BATCHES = 24`, `SHELF_LIFE_SPOILAGE_SHARE = 0.6`.
Raw milk supply requires the livestock domain; both `sell_direct` and `sell_product` are reachable on a dairy farm.

## Stage index

| Stage | Verdict | Document |
|---|---|---|
| 01 Identity and line profile | Fully functional | `stage-01-identity-and-line-profile.md` |
| 02 Build and capital | Fully functional | `stage-02-build-and-capital.md` |
| 03 Batch processing and lot minting | Fully functional | `stage-03-batch-processing-and-lot-minting.md` |
| 04 Shelf life and spoilage | Partially functional | `stage-04-shelf-life-and-spoilage.md` |
| 05 Sale gate and price authority | Partially functional | `stage-05-sale-gate-and-price-authority.md` |
| 06 Postharvest interaction | Fully functional | `stage-06-postharvest-interaction.md` |
| 07 Observation and alerts | Partially functional | `stage-07-observation-and-alerts.md` |
| 08 Failure modes and recovery | Fully functional | `stage-08-failure-modes-and-recovery.md` |
| 09 Profit, invariants and repeatability | Not verifiable economically | `stage-09-profit-invariants-and-repeatability.md` |

## Current findings (count: 4)

Ranked detail in `findings-and-fixes.md`. Top three:
1. **VF1 (Medium)** — status `expectedRevenueCents` uses the raw register price, not the settled direct-channel price.
2. **VF2 (Low)** — spoilage alert and compact observation omit `ageDays`/`daysToExpiry`.
3. **VF3 (Low)** — `sell_product` is livestock-gated; produce-only lines have one reachable outlet (dairy/meat lines reach both when the livestock domain is present).

All findings are `source-verified`; none is `runtime-probed`.

## Now-fixed / resolved items (verified against current source)

The checked-in predecessor pack (dated 2026-11-27 18:45) reported CF1–CF5 as open defects. All five are **resolved in current source** and are retained here only as `historical` context; they are not counted as current findings:

| Old ID | Old claim | Current source verdict |
|---|---|---|
| CF1 | repeat build mints a second NAV structure | **Fixed** — `buildProcessingLine` checks `ALREADY_INSTALLED` before `postLedgerEntry` (`value-added-processing.ts:512-514`). |
| CF2 | `sell_direct` lien keyed on descriptive product | **Fixed** — `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` keys the resolved lot id (`market-channels.ts`/`market-system.ts:1129`). |
| CF3 | no duplicate-batch guard | **Fixed and tightened** — `processValueAddedBatch` refuses any batch on a source lineage (`value-added-processing.ts:594-597`). The old carve-out (reprocess after the first output was fully sold) was removed by commit `d65e9624` on 2026-11-28, after the stale pack was written; it no longer applies. |
| CF4 | status omits the line profile | **Fixed** — `get_value_added_status` publishes `profiles: PROCESSING_LINES` (`registry/value-added-processing.ts:104`). |
| CF5 | spoilage changes NAV with no ledger write-down | **Fixed** — `advanceProcessingNight` posts one cash-neutral `losses`/`inventory` entry guarded by `batch.spoiled` (`value-added-processing.ts:825-863`). |

Source-of-truth note: `lat.md/crop-operations.md:76` still says the duplicate guard applies to a "still-live source lot"; current source is stricter (every repeat on the lineage is refused). That is documentation drift, not a runtime defect (VF5).

## Verification

`verification.md` records the exact files read, caller searches, source-derived arithmetic (including the in-horizon shelf-life check), and what could not be verified without runtime authorization. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified by this re-audit — only the deliverables in this folder were rewritten.
