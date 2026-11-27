# Findings and fixes — error-model consistency

Severity-ranked, proposals only. No repository file was changed.

## F1 — MEDIUM — `errorMessage` bypassed at 33 evidence-producing sites

**Evidence (source-verified):** `src/farmbench/core/errors.ts:172-180` defines the single audited `unknown`-to-`string` extractor, used by `harnessFaultFrom` (`:184`) and `classifyToolError` (`tool-codes.ts:942`). But `error instanceof Error ? error.message : String(error)` is duplicated at 33 other sites. Highest-impact: `src/farmbench/season/orchestration.ts:290,377,531` (harness-failure progress and manifest evidence), `src/farmbench/providers/session.ts:284,401,442,452,639,695,713` (transcript/telemetry), and the three fallback-warning producers `engine/compliance.ts:290`, `engine/crop-operations.ts:709`, `engine/spatial/grid-tick.ts:994`. `lat.md/error-model.md:53` and `lat.md/design-decisions.md:87` describe `errorMessage` as the shared extraction.

**Exact fix:** import `errorMessage` from `../core/errors.ts` (adjust path depth per file) and replace each inline ternary. Priority order: `season/orchestration.ts`, `providers/session.ts`, the three fallback producers, then CLI/validity/engine helpers. Behavior is identical today, so no test expectation needs changing; add a `tests/unit/core/errors.test.ts` case asserting `errorMessage({}) === '[object Object]'` and `errorMessage('x') === 'x'` to pin the shared semantics.

## F2 — LOW — handler result codes remain loose strings until the dispatcher

**Evidence (source-verified):** `src/farmbench/tools/registry-types.ts:35-41` declares `ToolInvocationResult.code: string`; `lat.md/error-model.md:21` says this is deliberate because engine helpers return `string`, with `requireToolResultCode` (`tool-codes.ts:881-886`) narrowing at `dispatcher.ts:631`. `canonicalToolCode` (`:897-902`) returns effectively `string` and its own docs warn callers to use `requireToolResultCode` when a closed union is needed.

**Exact fix:** none required today — the boundary is audited and `dispatcher.ts:1457-1470` fails closed on unregistered codes. If tightening is desired, change `ToolInvocationResult.code` to `ToolResultCode` only after every handler return literal is registered in `TOOL_RESULT_CODES`; do not widen the union or relax `requireToolResultCode` to silence a compile error.

## F3 — LOW — provider errors and farm-domain errors share no code namespace

**Evidence (source-verified):** `src/farmbench/providers/types.ts:45-80,132-215` defines a separate seven-value `ProviderErrorCode` and retry hints, while `core/errors.ts:18-58` defines 39 farm/protocol codes and `tool-codes.ts:31-56` defines canonical tool codes. `classifyProviderFailure` (`runner/failure-classification.ts`) folds provider evidence into attempt failure classes (`lat.md/runner-internals.md:35-37`), so the families stay distinct at scoring time.

**Exact fix:** none — merging the namespaces would change agent-visible status mapping, which the scope guardrails forbid. Recorded so future work does not "unify" them by widening `ToolResultCode`.

## F4 — MEDIUM — aggregate gate red prevents error-model claims from being machine-enforced

**Evidence (runtime-probed):** `bun run check` EXIT=1 at `file-size`; `bun run cycles` EXIT=1. `lat.md/code-quality-improvements.md:33` says all gates are green. Targeted error/errors/boundary suites are green (10 and 31 passes).

**Exact fix:** refresh `scripts/file-size-baseline.json:301-302` and repair the runtime cycle (architecture audit F1/F2), then re-run `bun run check`. Do not relax error-model tests or status mapping to reach green.
