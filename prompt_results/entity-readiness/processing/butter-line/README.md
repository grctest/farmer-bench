# Entity readiness — Butter processing line (re-run against current source)

**Overall verdict: Partially functional.** Technical support: source-present and reachable end to end for a farm that can source a `milk` raw lot; all five predecessor defects (CF1–CF5) are fixed. Two low-friction observation/pricing findings, one outlet-boundary finding, one dead-helper finding and one doc-drift finding remain (see below). Economic result: **Not demonstrated** — 9,500¢/kg is a provisional register price, not a proven realised price; capital payback and a fixed-seed 365-day profit are unproven by source alone.

Source-only re-run against current `src/farmbench` and `lat.md` (no `bun test`, no full check chain, no live provider, no dispatcher probe — no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario; seed **3**, horizon 365 days, recorded for documentation only. Runtime behavior is **not re-probed**.
Evidence labels: **source-verified** = direct read of current source; **committed-artifact** = checked-in dated doc/test, not proof of today's runtime; **runtime-probed** = none in this pack; **historical** = prior audit material, used only to identify now-fixed items. A source-only audit can establish a defect or an impossibility; it never claims dispatcher success.

## Persona / evidence basis

Fixed seed `3` (documentation only), `standard` ruleset, canonical opening scenario, 365-day horizon. Findings were formed from `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` plus root `README.md`/`CHANGELOG.md`, with `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the implementation map. No `plans/`, `deferred/`, `bun test`, check chain or live provider was used.

## Entity facts (source-verified)

`PROCESSING_LINES.butter` (`engine/value-added-processing.ts:44-185`): 4,500,000¢ capital, 180 kg/day, 0.045 yield, 45-day shelf life, 9,500¢/kg register price, `artisan` grade, raw family `milk`. `MAX_PROCESSING_LINES = 6` (`:277`), `MAX_PROCESSING_BATCHES = 24` (`:280`), `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:283`). Dairy raw lot requires the livestock domain, so both `sell_direct` and `sell_product` are reachable; VF3 is a documented boundary, not a dead outlet.

## Stage index

| Stage | Verdict | Document |
|---|---|---|
| 01 Identity and line profile | Fully functional | `stage-01-identity-and-line-profile.md` |
| 02 Build and capital | Fully functional | `stage-02-build-and-capital.md` |
| 03 Batch processing and lot minting | Fully functional | `stage-03-batch-processing-and-lot-minting.md` |
| 04 Shelf life and spoilage | Partially functional (VF2, VF4) | `stage-04-shelf-life-and-spoilage.md` |
| 05 Sale gate and price authority | Partially functional (VF1, VF3) | `stage-05-sale-gate-and-price-authority.md` |
| 06 Postharvest interaction | Fully functional | `stage-06-postharvest-interaction.md` |
| 07 Observation and alerts | Partially functional (VF2) | `stage-07-observation-and-alerts.md` |
| 08 Failure modes and recovery | Fully functional | `stage-08-failure-modes-and-recovery.md` |
| 09 Profit, invariants and repeatability | Not verifiable economically | `stage-09-profit-invariants-and-repeatability.md` |

## Current findings (count: 5)

Ranked detail in `findings-and-fixes.md`. Top three:
1. **VF1 (Medium)** — status `expectedRevenueCents` uses the raw register price, not the settled direct-channel price.
2. **VF2 (Low)** — value-added spoilage alert and compact observation omit `ageDays`/`daysToExpiry`.
3. **VF3 (Low)** — `sell_product` is livestock-gated (both outlets reachable).

All findings are `source-verified`; none is `runtime-probed`. The prompt's premise that this line is absent does not reproduce — `PROCESSING_LINES.butter` is present.

## Now-fixed / resolved items (verified against current source)

The checked-in predecessor pack reported CF1–CF5 as open. All five are **resolved in current source** and retained only as `historical` context; they are not counted as current findings:

| Old ID | Old claim | Current source verdict |
|---|---|---|
| CF1 | repeat build mints a second NAV structure | Fixed — `buildProcessingLine` checks `ALREADY_INSTALLED` before `postLedgerEntry` (`value-added-processing.ts:519-521,529`). |
| CF2 | `sell_direct` lien keyed on descriptive product | Fixed — `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` keys the resolved lot id (`market-channels.ts:593-609`). |
| CF3 | no duplicate-batch guard | Fixed and tightened — `processValueAddedBatch` refuses any batch on a source lineage (`value-added-processing.ts:602-605`). |
| CF4 | status omits the line profile | Fixed — `get_value_added_status` publishes `profiles: PROCESSING_LINES` (`tools/registry/value-added-processing.ts:104`). |
| CF5 | spoilage changes NAV with no ledger write-down | Fixed — `advanceProcessingNight` posts one cash-neutral `losses`/`inventory` entry guarded by `batch.spoiled` (`value-added-processing.ts:841-879`). |

## Verification

`verification.md` records exact files read, caller searches, source-derived arithmetic and what could not be verified without runtime authorization. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified by this re-audit — only the deliverables in this folder were rewritten.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Packaged shelf-life bonus unreachable from its tool (VF4); economics not verified by runtime probe.
- **Resolved since prior audit:** 4 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): VF4.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
