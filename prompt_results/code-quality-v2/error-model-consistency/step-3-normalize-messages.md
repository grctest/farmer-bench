# Step 3 — Normalize messages

`errorMessage` is the established extractor, but 36 call sites — including manifest and transcript evidence — still reimplement it inline.

## Evidence

- **source-verified:** `src/farmbench/core/errors.ts:178-180` defines the single audited extractor; `harnessFaultFrom` (`:183`) and `classifyToolError` (`tool-codes.ts:942`) use it.
- **source-verified:** inline conversions remain at `season/orchestration.ts:290,377,531` (harness-failure evidence), `providers/session.ts:284,401,442,452,639,695,713` (transcript/telemetry), and `session.ts:848` which substitutes a hard-coded `'INVALID_BATCH'` fallback. Additional sites span CLI, validity, engine and tool helpers.
- **source-verified:** `lat.md/error-model.md:53` says `errorMessage` is the single audited extraction shared by fault records, classification and handler rejections; `lat.md/code-quality-improvements.md:12` claims every caught value is normalized. Both are stronger than the current code.
- **runtime-probed:** `bun test tests/unit/core/errors.test.ts` → 4 pass, 0 fail (existing semantics covered, but not the inline sites).

## Proposed work

Import `errorMessage` in each listed file and replace the inline ternary (E1). For `session.ts:848`, use `errorMessage(error)` while preserving the envelope `notify` shape and the existing failure class. Add a pinning case for non-`Error` inputs. Behavior is identical today, so no test expectation changes.
