# Stage 1 - Orientation

Question: does the agent see which constants require a source or provisional tag before it acts?

## What works

`get_observation` always returns `evidenceStatusSummary: evidenceStatusReport()` (`src/farmbench/tools/registry/observe.ts:343`). `evidenceStatusReport` (`src/farmbench/catalog/evidence-status.ts:63`) tallies `provisional`, `sourced`, `verified`, `operator-supplied` and `untracked`, and publishes sorted `operatorSupplied`/`retrievalBacked` lists. `provenanceGapReport` (`src/farmbench/catalog/evidence-status.ts:98`) adds aggregate coverage over `REQUIRED_SOURCE_CONSTANT_IDS`, the retrieval-backed list and sorted `provisionalGaps`.

## What is broken

The gap report - the only view that names *missing* constants - is opt-in: `observe.ts:322-328` reads `includeProvenanceGapReport` from tool input or invoke context and `observe.ts:344-346` appends the report only then. That argument key is absent from the generated closed schema for `get_observation` (`src/farmbench/tools/input-schema-fallbacks.json`, tool list for `get_observation`; `fallbackArgKeysFor` in `src/farmbench/tools/input-schema-fallbacks.ts:1411`), and no other code sets the invoke-context flag (grep finds only `observe.ts`). `fallbackInputSchema` builds a closed schema with `additionalProperties: false` (`src/farmbench/tools/registry.ts:389-418`), so a native tool call carrying `includeProvenanceGapReport` is rejected at the boundary rather than honoured. The agent therefore sees status *counts* but cannot ask which constants are untagged.

The summary is also aggregate-only: it reports totals per status, not the constant ids behind `provisional`/`untracked`, so an agent cannot map a number to the catalog field it governs.

## Fix

Add `includeProvenanceGapReport` to `TOOL_ARG_KEYS_BY_NAME['get_observation']` (or an explicit `inputSchema` for the tool) in `src/farmbench/tools/input-schema-fallbacks.ts` and regenerate `input-schema-fallbacks.json`; include `provisionalGaps` ids in the default summary or document the opt-in in the tool description.

Runtime: not re-probed.
