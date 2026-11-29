# Verification — The flower value-added farmer

Control: seed **1** recorded (not executed); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No dispatcher probe or live model provider (no authorization): runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Method

Read the current `lat.md/` map, `README.md`, `CHANGELOG.md` source-first, then re-derived claims directly from `src/farmbench/` following `TOOL_REGISTRY` → visibility/schema → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants. Searched for callers of every named helper; a helper/state field with no live caller is reported as a gap. Every prior finding was re-checked against current source.

## Claims re-verified this run

| Prior claim | Current source | Result |
|---|---|---|
| no finished-good lineage (VA-05) | `quotes.ts:571-595` | **fixed** |
| no packaging state (VA-04) | `value-added-processing.ts:391,727-731` engine-only; tool passes 4 args | **partial** |
| prices not catalog-backed (VA-06) | `value-added-processing.ts:37-41,195`; no `processed_*` product rows | **reproduces** |
| buyer standing missing (AUD-03) | `market-channels.ts:359` | **fixed** |
| heat rule ignores flowers (AUD-02) | `crop-zones.ts:1343-1377`, `timing-curves.ts:595-653` | **reproduces** |
| no flower VA products (AUD-01) | `value-added-processing.ts:44-188` | premise stale |

## Limits

- No runtime probe/authorization: dispatcher success, batch yields, spoilage haircuts, and seed-1 profitability are not claimed. `bun test`, full check chain, and live providers not run, per prompt.
- Committed artifacts (`markets.json`, product catalog, `CHANGELOG.md`) are dated corroboration only.
- Technical support **partial** (VA-04, VA-06, AUD-02 open). Economic viability **not verifiable** from source, reported separately.
