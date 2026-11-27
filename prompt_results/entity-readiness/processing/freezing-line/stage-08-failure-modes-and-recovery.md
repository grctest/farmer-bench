# Stage 8: Failure modes and recovery — freezing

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
| Insufficient raw lot / cap / duplicate / caller price / stale lot / blocked lien guards are specific | `src/farmbench/engine/value-added-processing.ts:508-519,595-603,650-675,693-695; reg-market-channels.ts:660-688; reg-markets.ts:140-148` | source-verified | CF1/CF2/CF3/CF5 |
| Rejections return unchanged state | `All guards return `{state, code}` without posting` | source-verified | — |

## Complete trace

- **Guard paths:** INSUFFICIENT_FUNDS / RECORD_CAP_EXCEEDED / ALREADY_INSTALLED / INVALID_QUANTITY / DUPLICATE_BATCH / UNKNOWN_PRODUCT / WITHDRAWAL_BLOCKED / CAPACITY_EXCEEDED / NO_PROVENANCE / EXPIRED_PRODUCT / SALE_REQUIRES_LIEN_RELEASE.
- **Caller price:** Ignored and echoed in `ignoredArgs` at both outlets and at the batch tool.
- **Non-destructive:** No guard posts a ledger entry or mints a lot before succeeding.

## Findings raised in this stage

- CF1
- CF2
- CF3
- CF5

## Regression proposals

- **Positive:** Each guard returns a specific code with unchanged state and an actionable enabling tool.
- **Negative:** A rejected duplicate batch leaves no second `VAL-LOT-*`; a rejected lien sale posts no cash entry.
