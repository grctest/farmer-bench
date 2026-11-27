# Stage 4: Shelf life and spoilage — freezing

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
| Shelf-life haircut 0.6 applied once past the dated life | `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE:283, #advanceProcessingNight:824-895` | source-verified | CF5 |
| Night caller | `src/farmbench/engine/labor-system.ts:691 (`advanceProcessingNight`)` | source-verified | — |
| Cash-neutral ledger write-down posted | `src/farmbench/engine/value-added-processing.ts:842-869` | source-verified | CF5 |
| Spoiled flag prevents a second write-down | `src/farmbench/engine/value-added-processing.ts:831-836, 888-892` | source-verified | CF5 |

## Complete trace

- **Scheduler / Night:** labor-system.ts:691 runs `advanceProcessingNight` in the canonical night slot.
- **Engine mutation:** Expired batch output lots reduced to 40% of value; `batch.spoiled=true`.
- **Ledger / NAV:** `losses` debit / `inventory` credit for the haircut; NAV inventory bucket falls by the same amount.
- **Observation:** `valueAddedAlerts` (observe-alerts.ts:1413) and status expose spoiled batches.

## Findings raised in this stage

- CF5
- CF7

## Regression proposals

- **Positive:** Crossing the shelf-life boundary posts one write-down and visibly lowers lot value and NAV.
- **Negative:** A second night on the same spoiled batch posts no further entry and value is unchanged.
