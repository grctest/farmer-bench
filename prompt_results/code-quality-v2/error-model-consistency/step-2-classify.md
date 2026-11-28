# Step 2 — Classify

Failures map to the documented four families; no competing taxonomy was found.

## Evidence

- **source-verified:** `src/farmbench/catalog/validate.ts#validateCatalogValue` and `src/farmbench/runner/tool-validation.ts#validateToolArgs` reject wrong shapes before handlers run (`lat.md/error-model.md:35-39`).
- **source-verified:** `classifyToolError` (`tools/tool-codes.ts:941`) maps `ToolInputError` to `VALIDATION_ERROR` with `harness: false`, keeps typed `FarmBenchError` codes, and treats unexpected `TypeError`/`RangeError` as `HARNESS_ERROR` (`lat.md/code-quality-improvements.md:11-15`).
- **source-verified:** `src/farmbench/core/errors.ts#HarnessFault` and `#appendHarnessFault` bound fault records; `lat.md/error-model.md:49-55` documents the 32-fault and 2048-char caps.
- **runtime-probed:** `bun test tests/unit/core/errors.test.ts` → 4 pass, 0 fail.

## Proposed work

None. Do not merge provider and farm error namespaces; that would change agent-visible status mapping, which the scope guardrails forbid.
