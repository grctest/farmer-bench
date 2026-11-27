# Step 4 — Narrow unions

Use existing discriminators and predicates on tool envelopes and result codes
instead of casts. Read-only analysis; no edits.

## 4.1 The documented narrowing contract is in place

- `src/farmbench/runner/dispatcher.ts:333-338` — `ToolEnvelope<TData>` is a
  discriminated union on `ok`:
  `{ ok: true; data: TData } | { ok: false; data: TData & ToolFailureData }`.
  `ToolFailureData` is defined at `:321-331`.
- `:340-352` — `isSuccessfulEnvelope` and `isFailedEnvelope` are **type
  predicates** returning `envelope is ToolEnvelope<TData> & { ok: true|false }`.
- `lat.md/public-api.md:13-17` documents these as the consumer narrowing seam.
- `tests/unit/tools/boundary.test.ts:401-404` pins both arms non-`never`.
- A scan for manual `.filter(e => e.ok …)` / `.every(e => e.ok …)` narrowing in
  `src/` returned **no matches** — call sites use the predicates.
- `src/farmbench/tools/tool-codes.ts:55-59` — `ToolResultCode` is the closed union.

## 4.2 Verified fixed: result-code seam no longer casts

`requireToolResultCode` (`tool-codes.ts:605-610`) now ends in `return code;`
with **no** `as ToolResultCode`, because `isKnownToolCode` at `:629-637` is
declared `code is ToolResultCode` and checks every union arm ('OK',
`TOOL_RESULT_CODE_SET`, `BOUNDARY_RESULT_CODES`, canonical codes, `ERROR_CODES`).
This closes the prior F-03 gap and is a verify-fixed control (TCH-11).

`canonicalToolCode` (`:621-626`) still returns `CanonicalToolErrorCode | string`
— effectively `string`. Its doc (`:612-620`) states this is intentional and that
callers needing a closed union must use `requireToolResultCode`. Recorded as
**Info**, not a finding (TCH-11).

## 4.3 Live gap: envelope factory field-level casts (TCH-03, Medium-High)

`dispatcher.ts:584-619`:

```ts
function envelope<TData>(session, ok: boolean, code: string, data: TData): ToolEnvelope<TData> {
  ...
  return ok
    ? { ok: true, ...fields }
    : { ok: false, ...fields, data: data as TData & ToolFailureData }; // :618
}
```

The *whole-object* assertion present at the prior audit is gone (the comment at
`:580-583` now correctly says both literal arms are checked without a
whole-object assertion), **but** two field-level casts remain:

- `:618` — `data as TData & ToolFailureData` in the failed arm. `ok` is a
  `boolean` parameter, not a discriminant at construction time, so TypeScript
  cannot verify the arm.
- `:859` — in `invokeToolInternal`, the reprojection path
  `:854-859` uses `{ ...result, data: data as ToolFailureData }` for the
  `result.ok === false` branch.

Effect: every tool response passes through these casts; a future field added to
only one union arm could compile here and diverge at runtime. Proposed fix:
overload `envelope` on `ok: true` vs `ok: false` (so the discriminant is a
literal at each return), and type `boundToolResultData` per arm so `:859` needs
no cast. `rejectedToolEnvelope` at `:629-639` always passes `false`, so it can
call the failed overload directly. Runtime data must be unchanged (golden/no-op
regression after implementation). Full text in
[`findings-and-fixes.md`](findings-and-fixes.md#tch-03).

## 4.4 Live gap: redundant literal casts (TCH-10, Low)

- `dispatcher.ts:1115-1118` —
  `isKnownToolCode('NO_CREW') ? ('NO_CREW' as ToolResultCode) : 'PHASE_NOT_ALLOWED'`.
  `'NO_CREW'` is already a member of `TOOL_RESULT_CODES`
  (`tool-codes.ts:257`) and `isKnownToolCode` is now a predicate, so the cast is
  redundant.
- `dispatcher.ts:1228-1230` — same for `'NOT_IN_REFLECTION'`
  (registered at `tool-codes.ts:256`).

Proposed: bind `const NO_CREW_CODE: ToolResultCode = 'NO_CREW'` and similarly for
`NOT_IN_REFLECTION`; keep the runtime guards.

## 4.5 Live gap: union member asserted before the guard (TCH-08, Low)

`tools/registry/advanced-systems.ts:1129-1133` and `:1233-1237` cast a spread
contract to `(typeof contracts)[number]` via `as unknown as`, then call
`isExcusedContractStatus(status)` to reject unrecognized statuses. The cast
precedes the proof. Proposed: express the spread as the concrete variant type
(or narrow with the predicate first) so `contracts.map(...)` at `:1150-1152` /
`:1252` receives a verified member.

## 4.6 Narrowing controls to preserve

- `ToolEnvelope` predicates (`dispatcher.ts:341-352`).
- `isKnownToolCode` predicate (`tool-codes.ts:629-637`).
- `classifyToolError` returning `ClassifiedToolError.code: ToolResultCode`
  (`tool-codes.ts:645-679`) with the pin at `boundary.test.ts:383-386`.
- `requireToolResultCode` returning the exact union — pinned at
  `boundary.test.ts:388`.
- Do **not** widen `ToolResultCode`, `ToolEnvelope`, or `canonicalToolCode` to
  silence any error (scope guardrail, prompt §5).
