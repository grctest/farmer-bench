# Verification — freezing (processing-04-freezing-line.md)

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

## Symbol / claim checks performed

- **Profile row:** `value-added-processing.ts#PROCESSING_LINES` — present with published capital/capacity/yield/shelf life/price (**source-verified**).
- **Line cap:** `value-added-processing.ts#MAX_PROCESSING_LINES / invariants-extra.ts#assertValueAddedState` — present (<=6) (**source-verified**).
- **Build idempotence:** `value-added-processing.ts#buildProcessingLine:512` — present (`ALREADY_INSTALLED`) (**source-verified**).
- **Batch duplicate guard:** `value-added-processing.ts#processValueAddedBatch:595` — present (`DUPLICATE_BATCH`) (**source-verified**).
- **Caller-proof batch args:** `value-added-processing.ts#processValueAddedBatch signature` — present (lineId/lotId/clock only) (**source-verified**).
- **Shelf-life write-down:** `value-added-processing.ts#advanceProcessingNight:842` — present (`losses`/`inventory`) (**source-verified**).
- **Night caller:** `labor-system.ts:691` — present (**source-verified**).
- **Price authority:** `value-added-processing.ts#finishedGoodPriceCentsPerKg` — present; used by sell_direct and sell_product (**source-verified**).
- **Sale gates:** `market-channels.ts:660-688 / markets.ts:140-171` — present at both outlets (**source-verified**).
- **NAV buckets:** `scoring.ts#collectRawSums:540-565` — present (structures + inventory) (**source-verified**).

## Evidence-class accounting

| Class | Used here | Notes |
|---|---|---|
| source-verified | Yes | Direct reads of current `src/farmbench` and `lat.md/`; exact symbols and line numbers recorded in stage docs. |
| committed-artifact | Context only | Checked-in tests/docs are dated evidence, never proof of today's runtime. |
| runtime-probed | **No** | No `bun test`, no full check chain, no live provider and no fixed-seed dispatcher probe was run (no operator authorization). |
| historical | Yes, explicitly labelled | Prior audit packs were read for finding-ID continuity only. |

## Constraints honoured

- Wrote only to this prompt's Deliverables folder; no source, test, config, `lat.md/`, golden/reference artifact or other audit folder was modified.
- No `plans/` or `deferred/` file was used to establish current status.
- Arithmetic is source-derived only; no claim of runtime success is made.
