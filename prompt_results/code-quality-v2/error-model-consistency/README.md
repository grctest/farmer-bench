# Error-model consistency audit — index

Read-only audit of the typed error taxonomy and canonical tool-code seam. Role: senior engineer tightening the error contract without changing which operations succeed or fail. Nothing was edited.

## Evidence legend

- **source-verified** — checked against current code/docs.
- **runtime-probed** — command actually run; exit code quoted.

## Steps

1. [Inventory throws and codes](step-1-inventory.md) — raw throws, string codes, catch casts.
2. [Classify](step-2-classify.md) — four-family taxonomy assignment.
3. [Normalize messages](step-3-normalize.md) — `errorMessage` and bounded fault records.
4. [Use canonical codes](step-4-canonical-codes.md) — dispatcher narrowing and status mapping.
5. [Preserve fallbacks](step-5-preserve-fallbacks.md) — warning paths.
6. [Validation](step-6-validation.md) — types/check/error tests/`lat check`.

[Findings and exact fixes](findings-and-fixes.md).

## Verdict

**PARTIAL**: the taxonomy, canonical code union, dispatcher narrowing and fallback sink are implemented as documented. Two consistency gaps: ~33 inline `unknown`-to-`string` conversions bypass the audited `errorMessage`, and `ToolInvocationResult.code` remains a loose `string` at the handler boundary (documented as intentional, narrowed only at the dispatcher). No raw `throw new Error("…")` was found in tool handlers.
