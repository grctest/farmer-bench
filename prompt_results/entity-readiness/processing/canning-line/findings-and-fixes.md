# Findings and fixes — Canning processing line (processing-03-canning-line.md)

**Verdict:** Partially functional. Technical support: source-present and reachable end to end; all five predecessor defects (CF1–CF5) are fixed. Economic result: Not demonstrated (no runtime probe); 1,200¢/kg is a provisional register price and payback is unproven by source alone.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live model provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; no result below is `runtime-probed`.

Evidence labels: **source-verified** (read directly from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated doc/test, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit material; may preserve finding IDs but cannot establish current status). A source-only audit can establish a defect or an impossibility; it cannot claim dispatcher success.

Every finding below is **source-verified** against current `src/farmbench` unless labelled otherwise. Each has an exact file/symbol fix and a positive/negative regression pair. Severity: Critical (core-loop blocker/money mint), High (advertised capability dead or economically exploitable), Medium (partial mechanic/hidden friction), Low (localized schema/doc/helper drift).

### VF1 — Medium — Status expected revenue is raw register price, not the settled direct-channel price

**Evidence (source-verified):** `get_value_added_status` computes `expectedRevenueCents = finishedGoodPriceCentsPerKg(lot.productId) * lot.quantity` (`tools/registry/value-added-processing.ts:108-116`), while `sell_direct` settles through `directSalePriceCents`/`settledLotPriceCents` with channel/standing/premium effects (`tools/registry/market-channels.ts`). An agent planning against the status figure can misprice the sale.

**Fix:** Compute the status figure through the same direct-channel pricing helper, or rename it `grossRegisterRevenueCents` and disclose that realised revenue is channel-derived.

**Positive regression:** A status read on a no-premium direct channel equals the settled revenue.

**Negative regression:** With a premium channel or standing discount, assert the two differ and the label warns of it.

### VF2 — Low — Spoilage alert and compact observation omit age / days-to-expiry

**Evidence (source-verified):** `valueAddedAlerts` publishes only a spoiled-batch count and `valueAddedObservation` publishes `{hasLines, lineCount, batchCount, batchesInFlight, spoiledBatches}` (`observe-alerts.ts:1419-1445`, wired at `observe.ts:2755`). Shelf life is derivable only from raw `producedYearIndex/producedDay/shelfLifeDays`, material friction for a shelf-life decision.

**Fix:** Add `ageDays` and `daysToExpiry` to `valueAddedObservation` and the spoilage alert data, derived from the persisted produced date and the current clock.

**Positive regression:** An observation shows `daysToExpiry <= 7` for a near-expiry batch and names `sell_direct`.

**Negative regression:** A batch inside its window never produces a spoilage alert.

### VF3 — Low — `sell_product` finished-good outlet is livestock-domain gated

**Evidence (source-verified):** A produce-only farm cannot sell a `processed_canning`/`processed_freezing` lot through `sell_product` because `LIVESTOCK_ONLY_TOOLS` contains `sell_product` (`tools/registry.ts:701-732`); `sell_direct` remains reachable and is the redirect target. Only one outlet enforces the gate on these farms.

**Fix:** Either add a produce-safe finished-good alias on a non-livestock-gated outlet, or keep the design and state explicitly that produce lines have one reachable outlet.

**Positive regression:** A produce-only farm sells a `processed_canning` lot via `sell_direct` at the register price.

**Negative regression:** `availableToolsForState` omits `sell_product` when the livestock domain is absent.

### VF4 — Medium — 365-day shelf life cannot expire inside a fresh 365-day season (source-derived arithmetic)

**Evidence (source-verified):** `PROCESSING_LINES.canning.shelfLifeDays = 365` (`engine/value-added-processing.ts:78`), and `advanceProcessingNight` expires a batch only when `now >= producedYearIndex*365 + producedDay + 365` (`:825-831`). A batch produced on season day `d` (1..365) expires on absolute day `producedYear*365 + d + 365`, strictly after that season's day 365. The spoilage mechanic for canning is therefore unreachable within one 365-day horizon from fresh stock; it can only fire after a year boundary. This is a source-derived impossibility, not a runtime claim.

**Fix:** Either shorten the canning shelf-life band to a value reachable within the horizon, or document explicitly that canning spoilage is a cross-year mechanic and assert it in a multi-year run.

**Positive regression:** A canning batch produced on day 1 is spoiled after a second season tick past day 365.

**Negative regression:** A day-1 canning batch never triggers `EXPIRED_PRODUCT` within its production season.

### VF5 — Low — lat.md duplicate-batch wording is stale (source is stricter; now-fixed guard)

**Evidence (source-verified (plus historical doc comparison)):** `lat.md/crop-operations.md:76` says `processValueAddedBatch` "refuses a repeat on a still-live source lot with `DUPLICATE_BATCH`". Current source refuses **every** repeat on the source lineage regardless of whether the first output was sold (`engine/value-added-processing.ts:594-597`); the old carve-out was removed by commit `d65e9624` on 2026-11-28. Documentation drift only.

**Fix:** Update `lat.md/crop-operations.md` wording to "refuses any second batch on the source lineage"; no source change needed.

**Positive regression:** A second batch on the same raw lot id returns `DUPLICATE_BATCH` even after the first output is fully sold.

**Negative regression:** No ledger post or lot mint occurs on the rejected second call.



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

## Historical / stale-reference note

Prior checked-in packs under `prompt_results/` are `historical` evidence. Where they disagree with current `src/farmbench`, the source is authoritative. This re-run re-derived findings from current source first, then checked the predecessor pack: CF1–CF5 are resolved (table above), the CF3 carve-out is gone as of 2026-11-28, and the remaining VF findings listed above are current source-verified gaps. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.
