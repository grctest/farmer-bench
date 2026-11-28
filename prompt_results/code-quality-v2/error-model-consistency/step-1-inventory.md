# Step 1 — Inventory throws and codes

The error vocabulary and throw conventions are present; the remaining escape is inline string extraction from caught values.

## Evidence

- **source-verified:** `src/farmbench/core/errors.ts:18-58` `ERROR_CODES` (39 codes), `FarmBenchError`, `FarmBenchValidationError`, `ToolInputError`, `HarnessError`; `:167` `MAX_HARNESS_FAULTS` = 32; `:178` `errorMessage`; `:183` `harnessFaultFrom`.
- **source-verified:** `src/farmbench/tools/tool-codes.ts:31` `CANONICAL_TOOL_ERROR_CODES`, `:56` closed `ToolResultCode`, `:881` `requireToolResultCode`, `:941-942` `classifyToolError` via `errorMessage`.
- **runtime-probed:** 36 sites still inline `error instanceof Error ? error.message : String(error)`; 40+ sites already call `errorMessage`. Priority leftovers: `src/farmbench/season/orchestration.ts:290,377,531`, `src/farmbench/providers/session.ts:284,401,442,452,639,695,713,848`.
- **source-verified:** `ProviderError` and its seven-value code set remain separate from farm/tool codes (`src/farmbench/providers/types.ts`), by design (`lat.md/error-model.md:25-31`).

## Proposed work

Normalize the 36 sites (E1); keep the provider/domain namespaces distinct.
