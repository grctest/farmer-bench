# Findings and fixes — Freezing processing line (processing re-run)

**Verdict:** Partially functional. Technical support: source-present and reachable end to end; all five predecessor defects (CF1–CF5) are fixed. Economic result: Not demonstrated (no runtime probe); 1,500¢/kg is a provisional register price and payback is unproven by source alone.

Source-only re-run against current `src/farmbench` and `lat.md` (no `bun test`, no full check chain, no live provider, no dispatcher probe — no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario; seed **3**, horizon 365 days, recorded for documentation only. Runtime behavior is **not re-probed**.
Evidence labels: **source-verified** = direct read of current source; **committed-artifact** = checked-in dated doc/test, not proof of today's runtime; **runtime-probed** = none in this pack; **historical** = prior audit material, used only to identify now-fixed items. A source-only audit can establish a defect or an impossibility; it never claims dispatcher success.

Every finding below is **source-verified** against current `src/farmbench` unless labelled otherwise. Each has an exact file/symbol fix and a positive/negative regression pair. Severity: Critical (core-loop blocker/money mint), High (advertised capability dead or economically exploitable), Medium (partial mechanic/hidden friction), Low (localized schema/doc/helper drift).

### VF1 — Medium — Status `expectedRevenueCents` uses the raw register price, not the settled direct-channel price

**Evidence (source-verified):** `get_value_added_status` computes `expectedRevenueCents = finishedGoodPriceCentsPerKg(productId) * quantity` (`tools/registry/value-added-processing.ts:108-116`), but `sell_direct` settles from the register base through `directSalePriceCents` (channel premium + buyer standing) and `settledLotPriceCents` (`tools/registry/market-channels.ts:928-947`). An agent planning against the status figure can misprice the realised sale.

**Fix:** Compute the status figure through the same direct-channel settlement helper, or rename it `grossRegisterRevenueCents` and disclose that realised revenue is channel-derived.

**Positive regression:** Status on a no-premium direct channel equals settled revenue.

**Negative regression:** With a premium channel or standing discount, the two differ and the label warns of it.

### VF2 — Low — Value-added spoilage alert and compact observation omit age / days-to-expiry

**Evidence (source-verified):** `valueAddedAlerts` publishes only a spoiled-batch count and `valueAddedObservation` publishes `{hasLines,lineCount,batchCount,batchesInFlight,spoiledBatches}` (`engine/observe-alerts.ts:1419-1446`, wired at `engine/observe.ts:3123`). Shelf life is derivable only from raw `producedYearIndex/producedDay/shelfLifeDays`, material friction for a perishable-lot decision. (By contrast `postharvestAlerts` does disclose `ageDays` for graded lots at `observe-alerts.ts:1473-1495`.)

**Fix:** Add `ageDays` and `daysToExpiry` to `valueAddedObservation` and the spoilage alert data, derived from the persisted produced date and the current clock.

**Positive regression:** An observation shows `daysToExpiry <= 7` for a near-expiry batch and names `sell_direct`.

**Negative regression:** A batch inside its window never produces a spoilage alert.

### VF3 — Low — `sell_product` finished-good outlet is livestock-domain gated

**Evidence (source-verified):** `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (`tools/registry.ts:702-712`), so `availableToolsForState` exposes it only when the livestock domain is present (`:715-734`). Cheese/butter/curing already require that domain for the raw lot, so both outlets are reachable; produce-only canning/freezing farms have one reachable outlet.

**Fix:** Either add a produce-safe finished-good alias on a non-gated outlet, or keep the design and state explicitly that produce lines have one reachable outlet.

**Positive regression:** A produce-only farm sells a `processed_*` lot via `sell_direct` at the engine price.

**Negative regression:** `availableToolsForState` omits `sell_product` when the livestock domain is absent.

### VF4 — Low — Packaged shelf-life bonus and packaging cost are unreachable from the public tool

**Evidence (source-verified):** Current source adds `processValueAddedBatch(.., packaged = false)` with `PACKAGED_SHELF_LIFE_BONUS_DAYS = 7` and `PACKAGING_COST_CENTS_PER_KG = 3` (`engine/value-added-processing.ts:284-285,590,674-677,726-732`). The only production caller (`tools/registry/value-added-processing.ts:50-59`) passes four arguments, so `packaged` is always false. A helper/state field with no live caller is not an implemented loop.

**Fix:** Expose an explicit `packaged` boolean in the `process_value_added_batch` tool schema and forward it to `processValueAddedBatch`, or remove the dead parameter.

**Positive regression:** A packaged batch posts `packagingCostCents` and books a 7-day-longer shelf life.

**Negative regression:** An unpackaged caller label cannot obtain the bonus or the charge implicitly.

### VF5 — Low — `lat.md` duplicate-batch wording is stale (source is stricter)

**Evidence (source-verified):** `lat.md/crop-operations.md:76` says `processValueAddedBatch` refuses a repeat on a 'still-live source lot'. Current source refuses **every** repeat on the source lineage regardless of whether the first output was sold (`engine/value-added-processing.ts:602-605`). Documentation drift only; the stricter guard is now-fixed behavior.

**Fix:** Update the `lat.md/crop-operations.md` wording to 'refuses any second batch on the source lineage'; no source change needed.

**Positive regression:** A second batch on the same raw lot id returns `DUPLICATE_BATCH` even after the first output is fully sold.

**Negative regression:** No ledger post or lot mint occurs on the rejected second call.

## Now-fixed / resolved items (verified against current source)

Predecessor findings CF1–CF5 are resolved and retained only as `historical` context:

| Old ID | Old claim | Current source verdict |
|---|---|---|
| CF1 | repeat build mints a second NAV structure | Fixed — `buildProcessingLine` checks `ALREADY_INSTALLED` before `postLedgerEntry` (`value-added-processing.ts:519-521,529`). |
| CF2 | `sell_direct` lien keyed on descriptive product | Fixed — `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` keys the resolved lot id (`market-channels.ts:593-609`). |
| CF3 | no duplicate-batch guard | Fixed and tightened — `processValueAddedBatch` refuses any batch on a source lineage (`value-added-processing.ts:602-605`). |
| CF4 | status omits the line profile | Fixed — `get_value_added_status` publishes `profiles: PROCESSING_LINES` (`tools/registry/value-added-processing.ts:104`). |
| CF5 | spoilage changes NAV with no ledger write-down | Fixed — `advanceProcessingNight` posts one cash-neutral `losses`/`inventory` entry guarded by `batch.spoiled` (`value-added-processing.ts:841-879`). |

## Historical / stale-reference note

Prior checked-in packs under `prompt_results/` are `historical` evidence. Where they disagree with current `src/farmbench`, the source is authoritative. This re-run re-derived findings from current source first, then checked the predecessor pack. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.
