# Step 4 — Use canonical codes and narrow at the seam

## 4.1 Current code inventory

- `CANONICAL_TOOL_ERROR_CODES` (`src/farmbench/tools/tool-codes.ts:31-42`): 10
  canonical literals (`VALIDATION_ERROR`, `NOT_FOUND`, `PHASE_NOT_ALLOWED`,
  `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `PRECONDITION_FAILED`,
  `POND_NOT_STOCKED`, `INSUFFICIENT_CASH`, `INVENTORY_SHORT`, `HARNESS_ERROR`).
- `ToolResultCode` (`:55-59`) is a closed union over canonical + boundary +
  handler + protocol codes; `TOOL_RESULT_CODES` (`:138-492`) is the handler
  inventory and `BOUNDARY_RESULT_CODES` (`:73-89`) the dispatcher inventory.
- `LEGACY_TOOL_CODE_ALIASES` (`:62-70`) maps five legacy codes (`UNKNOWN_ID`,
  `UNKNOWN_TOOL`, `UNKNOWN_ACTION`, `INSUFFICIENT_FUNDS`, `TOOL_NOT_AVAILABLE`).
- `toolStatusForCode` (`src/farmbench/tools/registry-types.ts:332-350`) maps any
  registered non-harness code to `rejected` and `HARNESS_ERROR` to `error`.

## 4.2 Narrowing seam is intact

`requireToolResultCode` (`tool-codes.ts:605-610`) is the single point where the
loose `ToolInvocationResult.code: string` (`registry-types.ts:21-27`) becomes the
closed `ToolResultCode`. It is called in `envelope()`
(`runner/dispatcher.ts:584-619`, specifically `:597`). Unknown handler codes fail
closed at `runner/dispatcher.ts:1408-1419` before narrowing. Tests pin the seam:
`tests/unit/tools/boundary.test.ts:143-151` (unknown code throws), `:289-306`
(every literal handler code registered), `:375-401` (compile-time contracts).

## 4.3 Wire contract: current reality vs documentation

The dispatcher emits the handler's **raw** code; `envelope()` calls
`requireToolResultCode` but never `canonicalToolCode`. The source doc block was
updated to say exactly this (`tool-codes.ts:10-18`): "Legacy codes stay on the
wire for agent-visible stability;   canonical codes are a consumer-branching vocabulary, and `canonicalToolCode`
 is an opt-in helper — the dispatcher never rewrites an emitted code." The helper doc (`:612-620`) repeats it.

Tests pin legacy codes on the wire: `tests/unit/tools/boundary.test.ts:231,238`
expect `UNKNOWN_WORK_ORDER`, and `:153-157` / `:337-348` treat
`canonicalToolCode` as an opt-in identity/alias lookup.

**Gap:** `lat.md/error-model.md:15` still reads "Tool results normalize legacy
aliases into one canonical code set," and `lat.md/tool-domains.md:21-23`
describes one canonical vocabulary with normalization. Those claims now
contradict the source doc and the wire behavior. Proposed text-only fix: rewrite
`lat.md/error-model.md:13-19` and `lat.md/tool-domains.md:19-23` to state that
canonical codes are the consumer-branching vocabulary, legacy codes remain on
the wire, and `canonicalToolCode` is opt-in. No behavior change.

## 4.4 `canonicalToolCode` return type is vacuous

`tool-codes.ts:621-626` declares
`canonicalToolCode(code: string): CanonicalToolErrorCode | string`. Because
`CanonicalToolErrorCode` is a subtype of `string`, the union collapses to
`string`; the compile-time assertion at `tests/unit/tools/boundary.test.ts:381`
pins `toEqualTypeOf<string>()`. The doc block (`:612-620`) now explicitly
acknowledges the wide return type and directs callers needing a closed union to
`requireToolResultCode`, so this is an intentional, documented contract rather
than an undetected bug. If a future change wires the helper into the dispatcher,
propose a branded `LegacyToolCode` return plus an
`isCanonicalToolErrorCode(code): code is CanonicalToolErrorCode` guard.
