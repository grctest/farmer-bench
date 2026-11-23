# Step 4 — Use canonical codes and narrow handler strings at the dispatcher seam

## 4.1 What exists

The code model is deliberately layered (`tools/tool-codes.ts:10-18`):

- `CANONICAL_TOOL_ERROR_CODES` (`:23-34`) — 10 codes consumers should branch on.
- `LEGACY_TOOL_CODE_ALIASES` (`:54-62`) — maps `UNKNOWN_ID`, `UNKNOWN_TOOL`,
  `UNKNOWN_ACTION`, `INSUFFICIENT_FUNDS`, `TOOL_NOT_AVAILABLE` to canonical codes.
- `TOOL_RESULT_CODES` (`:86-428`) — the generated handler-code inventory.
- `BOUNDARY_RESULT_CODES` (`:65-80`) — dispatcher-emitted codes.
- `ERROR_CODES` (`core/errors.ts:14-54`) — protocol codes accepted as tool codes.
- `ToolResultCode` (`:47-51`) — closed union over all of the above.
- `isKnownToolCode` (`:546-554`) — O(1) membership test.
- `requireToolResultCode` (`:529-534`) — validates with `isKnownToolCode`, throws
  `TypeError` on an unregistered code, then returns `code as ToolResultCode`.
- `canonicalToolCode` (`:537-543`) — returns the code when already canonical,
  otherwise `LEGACY_TOOL_CODE_ALIASES[code] ?? code`.
- `toolStatusForCode` (`registry-types.ts:305-323`) — maps a code to
  `ok`/`queued`/`partial`/`rejected`/`error`.

`lat.md/error-model.md:15-19` and `lat.md/tool-domains.md:21-23` describe this
as a single pipeline: handler strings → `requireToolResultCode` narrowing →
canonical normalization → a stable agent-visible code and status.

## 4.2 The seam actually used

`envelope()` (`runner/dispatcher.ts:587-620`) is the only construction point for
public `ToolEnvelope`s. It computes the status from the raw string
(`:594 toolStatusForCode(code)`) and narrows with
`:601 code: requireToolResultCode(code)`. There is **no** call to
`canonicalToolCode` anywhere in `src/farmbench/` — a source-wide caller trace
found it only in its own definition (`tool-codes.ts:537`), its doc comment
(`:17`), and `tests/unit/tools/boundary.test.ts:103-105,281`.

Consequences:

- A handler returning `UNKNOWN_ID`, `INSUFFICIENT_FUNDS`, or `TOOL_NOT_AVAILABLE`
  reaches the agent with that legacy code, not `NOT_FOUND` / `INSUFFICIENT_CASH`
  / `PHASE_NOT_ALLOWED`. The boundary test pins the legacy behavior explicitly:
  `boundary.test.ts:154,161` expect `UNKNOWN_WORK_ORDER` (which is not even in
  `LEGACY_TOOL_CODE_ALIASES`) rather than a canonical code.
- `toolStatusForCode` already treats both legacy and canonical codes as
  `rejected` (`registry-types.ts:314-322`), so the *status* is stable; only the
  agent-visible `code` string is not canonicalized.

## 4.3 Type-level weakness

`canonicalToolCode` is declared as:

```ts
export function canonicalToolCode(code: string): CanonicalToolErrorCode | string
```

Because `CanonicalToolErrorCode` is a subtype of `string`, the union collapses
to `string`. The return type therefore provides no compile-time guarantee that
the result is canonical, even though the function's name and docs promise one.
The `ToolResultCode` union itself is sound and `requireToolResultCode` is a
real narrowing point; this weakness is confined to `canonicalToolCode`.

## 4.4 Inventory coverage and gaps

- `tests/unit/tools/boundary.test.ts:214-229` re-extracts literal `code: '…'`
  values from `tools/**` and asserts every one is registered. Good coverage for
  handler literals; it does not cover codes produced dynamically by engine
  helpers.
- The dispatcher's fallback at `:1337-1350` converts any unregistered code into
  `HARNESS_ERROR` plus a harness fault — a safe fail-closed behavior.
- All 36 uppercase literals in `dispatcher.ts` were checked against the
  registered sets (step 2.5); none are unregistered.

## 4.5 Proposed canonical-code changes (detail in findings-and-fixes.md)

1. Decide the agent-visible contract explicitly:
   - **Option A (behavioral, higher risk):** call `canonicalToolCode` before
     `requireToolResultCode` in `envelope()`, preserve the original string in
     `data.legacyCode`, update `boundary.test.ts:154,161` and any golden/API
     artifacts, and verify status mapping is unchanged.
   - **Option B (docs-only, lower risk — recommended under the stability
     guardrail):** keep raw codes on the wire and reconcile
     `lat.md/error-model.md:15-17` and `lat.md/tool-domains.md:21-23` to state
     that canonical codes are a consumer-branching vocabulary, not a wire
     normalization step; delete or clearly mark `canonicalToolCode` as a
     opt-in helper.
2. If Option A is chosen, tighten `canonicalToolCode`'s return type so callers
   get a real guarantee instead of `string`.
3. Keep `requireToolResultCode` as the single narrowing seam; do not loosen
   `isKnownToolCode` or the fail-closed `HARNESS_ERROR` fallback.

No code was changed; these are proposals only.
