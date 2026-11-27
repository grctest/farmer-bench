# Findings and fixes — cheese (processing-01-cheese-line.md)

**Verdict:** Partially functional. Technical support: Source-present and reachable end to end; the previously reported missing idempotence, duplicate-batch, lien-by-lot and spoil-ledger defects are fixed in current source. Economic result: Not demonstrated (no runtime probe); 8,500¢/kg is a register price, not a proven realised price, and raw milk supply plus payback are unproven by source alone.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

## Ranked findings

### CF6 — Medium — Status expected revenue is raw register price, not the settled direct-channel price

**Evidence (src/farmbench/tools/registry/value-added-processing.ts:108-116; src/farmbench/tools/registry/market-channels.ts:928-947 (`directSalePriceCents`, `settledLotPriceCents`)):** `expectedRevenueCents = salePriceCentsPerKg * lot.quantity` ignores the channel premium, standing, certification premium and `settledLotPriceCents` applied on the real `sell_direct` path, so the number an agent plans against can differ from what settles.

**Fix:** Compute the status figure through the same direct-channel pricing helper, or rename it `grossRegisterRevenueCents` and disclose that realised revenue is channel-derived.

**Positive regression:** status revenue equals settled revenue on a direct channel with no premium or standing effects.

**Negative regression:** with a premium channel, assert the two differ and the label warns of it.

### CF1 — Low — STALE: prior pack claimed no build idempotence guard

**Evidence (src/farmbench/engine/value-added-processing.ts#buildProcessingLine:512-514 (`ALREADY_INSTALLED` before ledger post)):** The prior audit's F1 ('repeat build mints a second NAV-bearing structure') is false against current source. The per-kind guard precedes `postLedgerEntry`, so a failed repeat posts nothing.

**Fix:** Update the stale prior audit README/findings to cite `ALREADY_INSTALLED`; no source change needed.

**Positive regression:** two `build_processing_line` calls for this line produce one structure and one `ALREADY_INSTALLED` rejection.

**Negative regression:** assert the second call returns no ledger entry and no second id.

### CF2 — Low — STALE: prior pack claimed `sell_direct` lien keyed on product

**Evidence (src/farmbench/tools/registry/market-channels.ts:590-609 (`lienSaleGuard(state.programsState?.applications ?? [], lot.id)`)):** The prior audit's F2 is false: the resolved lot id is the guard key, so a pledged finished lot cannot slip through by renaming the descriptive product argument.

**Fix:** Update the stale prior audit README/findings to cite the lot-id guard; no source change needed.

**Positive regression:** a pledged `VAL-LOT-*` lot is rejected with `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool:'release_lien'`.

**Negative regression:** a lot-id mismatch cannot clear the guard.

### CF3 — Low — STALE: prior pack claimed no duplicate-batch guard

**Evidence (src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:595-603 (`DUPLICATE_BATCH`)):** The prior audit's F3 is false: a second batch on a still-live source lot is refused before any cost post or lot mint.

**Fix:** Update the stale prior audit README/findings; no source change needed.

**Positive regression:** two batch calls on one milk/meat/produce lot yield one output lot plus `DUPLICATE_BATCH`.

**Negative regression:** after the first output is fully sold the raw remainder can be processed again (documented carve-out).

### CF4 — Low — STALE: prior pack claimed status omitted the line profile

**Evidence (src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:104 (`profiles: PROCESSING_LINES`)):** The prior audit's F4 is false: `get_value_added_status` publishes the full profile table together with lines, batches and priced finished lots.

**Fix:** Update the stale prior audit README/findings; no source change needed.

**Positive regression:** status output includes `profiles.cheese` (or the audited line) with its published capital/capacity/yield/shelf life/price.

**Negative regression:** assert no profile key is missing from the status payload.

### CF5 — Low — STALE: prior pack claimed spoilage changes NAV with no ledger write-down

**Evidence (src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:842-869 (cash-neutral `losses`/`inventory` entry)):** The prior audit's F5 is false: expired lots are haircut once (guarded by `batch.spoiled`) and the matching write-down is posted so NAV reconciles with the ledger.

**Fix:** Update the stale prior audit README/findings; no source change needed.

**Positive regression:** crossing the shelf-life boundary posts one `losses`/`inventory` entry and reduces lot value by 60%.

**Negative regression:** a second night on the same spoiled batch posts no further write-down.

### CF7 — Low — Spoilage observation lacks explicit age / days-to-expiry

**Evidence (src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:1413-1426, #valueAddedObservation:1429-1440, #salesAlertEnablingTool:2327):** The alert discloses a count and the enabling tool is mapped to `get_value_added_status`, but neither the alert nor the compact observation publishes `ageDays` or `daysToExpiry`; those are only derivable from raw batch fields, which is material agent friction for shelf-life decisions.

**Fix:** Add `ageDays` and `daysToExpiry` to `valueAddedObservation` and the spoilage alert data, derived from `producedYearIndex/producedDay/shelfLifeDays` and the current clock.

**Positive regression:** an observation shows `daysToExpiry <= 7` for a near-expiry batch and names `sell_direct`.

**Negative regression:** a batch inside its window never produces a spoilage alert.

### CF8 — Low — `sell_product` finished-good outlet is livestock-domain gated

**Evidence (src/farmbench/tools/registry.ts#availableToolsForState:701-732 (`LIVESTOCK_ONLY_TOOLS` contains `sell_product` at 709); src/farmbench/tools/registry/markets.ts:654-699):** Finished goods from produce-only farms are settled through `sell_direct`, not `sell_product`. This is documented in the batch tool description, but the price-authority claim 'every outlet' has one reachable outlet on those farms rather than two.

**Fix:** Either add a produce-safe finished-good alias on a non-livestock-gated outlet, or keep the current design and state explicitly in the audit that only one outlet is reachable for produce lines.

**Positive regression:** a produce-only farm can sell a `processed_canning` lot via `sell_direct` at the register price.

**Negative regression:** `availableToolsForState` omits `sell_product` because the livestock domain is absent.

## Historical / stale-reference note

Prior checked-in audit packs under `prompt_results/` are dated `historical` evidence. Where they disagree with current `src/farmbench`, the source is authoritative; stale claims are registered above with an exact fix and regression pair. No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.
