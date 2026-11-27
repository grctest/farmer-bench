# Stage 3: Batch processing and lot minting — freezing

**Verdict: Fully functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Profile is one row in `PROCESSING_LINES`; `MAX_PROCESSING_LINES=6` is also enforced in invariants | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES (44), #MAX_PROCESSING_LINES (277); src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState (864)` | source-verified | — |
| Exactly one registry entry for each tool; duplicate names rejected at construction | `src/farmbench/tools/registry.ts#TOOL_REGISTRY (578), #TOOL_BY_NAME (635-644)` | source-verified | — |
| Tool schemas are exported from provider-visible tools; placeholder tools are hidden | `src/farmbench/tools/registry.ts#providerVisibleTools (736), #exportToolSchemas (802)` | source-verified | — |
| State availability filters phase, `available`, prerequisite domain and livestock-only set | `src/farmbench/tools/registry.ts#availableToolsForState (714)` | source-verified | — |
| Dispatcher validates then normalizes then invokes the handler | `src/farmbench/runner/dispatcher.ts#invokeTool (832), #invokeToolCore (915), src/farmbench/tools/registry-types.ts#normalizeToolArgKeys (325)` | source-verified | — |
| Batch handler accepts only lineId/lotId/clock — no quantity or price argument | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:578-583; reg-value-added-processing.ts:50-59` | source-verified | — |
| Integer output kg = max(1, round(consumedKg * yieldRatio)) | `src/farmbench/engine/value-added-processing.ts:687` | source-verified | — |
| `VAL-LOT-`/`VAL-BATCH-` ids minted | `src/farmbench/engine/value-added-processing.ts:707-709` | source-verified | — |
| Duplicate batch guard | `src/farmbench/engine/value-added-processing.ts:595-603 (`DUPLICATE_BATCH`)` | source-verified | CF3 |
| Caller price/grade keys ignored and echoed | `reg-value-added-processing.ts:70-83` | source-verified | — |

## Complete trace

- **Public tool / schema:** `process_value_added_batch` (reg-value-added-processing.ts:44-87); aliases line_id/lot_id; ignoredKeys grade/priceCents/priceCentsPerKg/valueCents.
- **Handler:** Looks up owned line by id and raw lot by id; calls `processValueAddedBatch`.
- **Engine mutation:** Consumes raw units, mints `processed_<kind>` lot, appends batch, posts labour+energy cost, records chain audit.
- **Persisted state:** `inventory`, `valueAdded.batches`, `processedDayKey`/`processedTodayKgByLine`, ledger/cash.
- **Observation:** Redirect hint `['sell_direct']`; status shows new lot.
- **Ledger / NAV:** Only transformation cost crosses the ledger boundary; lot value = raw value + cost.

## Findings raised in this stage

- CF3

## Regression proposals

- **Positive:** A valid raw lot produces one integer-kg `processed_*` lot with engine grade and value and one cost entry.
- **Negative:** A caller-supplied `priceCents`/`grade` is echoed in `ignoredArgs` and never changes the minted lot; a second pass on a live lot returns `DUPLICATE_BATCH`.
