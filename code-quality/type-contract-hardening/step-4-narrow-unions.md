# Step 4 — Narrow unions

Use the existing discriminators and helper predicates on tool envelopes and
result codes instead of casts. This document records the audit; every change is
**proposed** in findings **F-03, F-05, F-12** and is not applied.

## 4.1 The discriminators and predicates that already exist

- `ToolEnvelope<TData = unknown>` (`runner/dispatcher.ts:339-343`) is
  `ToolEnvelopeBase & ({ ok: true; data: TData } | { ok: false; data: TData & ToolFailureData })`.
  Its comment (`:330-338`) says narrowing on `ok` refines `data` "without a
  cast". The predicates `isSuccessfulEnvelope` / `isFailedEnvelope`
  (`:346-357`) are published for `.filter` / `.every` call sites
  (`lat.md/public-api.md:17`).
- `ToolResultCode` (`tools/tool-codes.ts:47-51`) is a closed union of canonical,
  boundary, handler, and `ErrorCode` literals. `isKnownToolCode`
  (`:545-554`) checks membership in the registered sets. `requireToolResultCode`
  (`:521-534`) is documented as the single narrowing seam: "narrow engine-helper
  `string` codes to the closed public union at one audited point."

## 4.2 F-03 — `requireToolResultCode` narrows by boolean, then casts

`tools/tool-codes.ts:529-534`:

```ts
export function requireToolResultCode(code: string): ToolResultCode {
  if (!isKnownToolCode(code)) {
    throw new TypeError(`Unregistered tool result code: ${code}`);
  }
  return code as ToolResultCode;
}
```

`isKnownToolCode` (`:546`) is declared `: boolean`, so the `if` does not narrow
`code` and the trailing `as ToolResultCode` is required. This is a genuine
narrowing seam, but it uses a runtime check and a cast instead of a type
predicate.

**Proposed fix (F-03):** change the signature of `isKnownToolCode` to
`export function isKnownToolCode(code: string): code is ToolResultCode`. The
body is unchanged — it already checks every arm of the union (`'OK'`,
`TOOL_RESULT_CODE_SET`, `BOUNDARY_RESULT_CODE_SET`, canonical codes, `ERROR_CODES`).
Then `requireToolResultCode` returns `code` directly:

```ts
export function requireToolResultCode(code: string): ToolResultCode {
  if (!isKnownToolCode(code)) {
    throw new TypeError(`Unregistered tool result code: ${code}`);
  }
  return code;
}
```

Runtime behavior is identical (same boolean check, same throw). This also lets
the two `isKnownToolCode('…') ? ('…' as ToolResultCode) : …` expressions in the
dispatcher be simplified **without removing their runtime guard** (see F-12).

**Related, lower severity:** `canonicalToolCode` (`tool-codes.ts:537-543`) and
`isKnownToolCode` (`:551-552`) cast the literal tuples to `readonly string[]`
to call `.includes(code)`. Proposed: derive `ReadonlySet<string>` members from
`CANONICAL_TOOL_ERROR_CODES` and `ERROR_CODES` once (the module already builds
four such sets at `:494-504`) and call `.has(code)`, removing the array casts.

## 4.3 F-05 — `envelope()` builds a union with a single trailing cast

`runner/dispatcher.ts:587-619` (read in full in the audit):

```ts
function envelope<TData>(
  session: ToolSession,
  ok: boolean,
  code: string,
  data: TData,
): ToolEnvelope<TData> {
  // … builds snap/status/phase/rounds …
  return {
    ok,
    status,
    code: requireToolResultCode(code),
    data,
    // … advisory spread …
    availableTools: availableTools(session),
  } as ToolEnvelope<TData>;
}
```

The doc comment (`:581-586`) acknowledges "the single assertion below ... is
confined to this factory: `ok` is a boolean at construction time but is always
one literal at runtime." The cast is therefore *documented and bounded*, which
is better than an ad-hoc cast — but the spec explicitly asks to replace casts
with narrowing where a closed discriminant exists.

**Proposed fix (F-05):** build the discriminant branches explicitly. Compute
the shared fields once, then branch on `ok` and return one of two literal
objects, e.g.:

```ts
const base = { status, code: requireToolResultCode(code), /* …common fields… */ };
return ok
  ? ({ ...base, ok: true, data } as ToolEnvelope<TData>)
  : ({ ...base, ok: false, data: data as TData & ToolFailureData } as ToolEnvelope<TData>);
```

This is a *minimal* proposal: the two narrow casts that remain are localized to
the exact field whose type genuinely differs per branch, and the `ok: true` /
`ok: false` literals are checked against the union. A stronger alternative is
an overload pair on `envelope` (`ok: true` → success envelope, `ok: false` →
failure envelope) so even those casts disappear; that requires auditing all
call sites (`rejectedToolEnvelope` at `:630-640` passes `false`; success call
sites pass `true`). Because this touches a hot builder used by every tool
response, it should be implemented and golden-tested as a separate change.

**Related:** `runner/dispatcher.ts:859` —
`: { ...result, data: data as ToolFailureData }` in the `result.ok === false`
branch. The `ok` discriminant already narrows `result` to the failure arm; the
cast exists because `boundToolResultData(projected)` returns a broader type.
Proposed: type `boundToolResultData` to return `ToolFailureData` when its input
is a failed envelope (an overload keyed on the envelope's `ok`), so the cast at
`:859` is removed without changing runtime data.

## 4.4 F-12 — redundant literal and widening casts

| Site | Current | Proposed |
|---|---|---|
| `runner/dispatcher.ts:1107-1110` | `const code = noCrew && isKnownToolCode('NO_CREW') ? ('NO_CREW' as ToolResultCode) : 'PHASE_NOT_ALLOWED';` | Keep the `isKnownToolCode` runtime guard (do not change behavior), but bind a typed constant `const NO_CREW: ToolResultCode = 'NO_CREW';` (the literal is already registered at `tool-codes.ts:259`) and use it in the true branch. With F-03 the guard also narrows. |
| `runner/dispatcher.ts:1190-1192` | `isKnownToolCode('NOT_IN_REFLECTION') ? ('NOT_IN_REFLECTION' as ToolResultCode) : 'PHASE_NOT_ALLOWED'` | Same typed-constant treatment; `'NOT_IN_REFLECTION'` is registered at `tool-codes.ts:79`. |
| `engine/tick.ts:127` | `if (index === undefined \|\| (system.name as string) === 'clock')` | `system.name` is `Exclude<TickSystemName, 'clock'>` (`:49`), so the cast widens a closed literal union to make an intentionally defensive comparison compile. Proposed: `String(system.name) === 'clock'` (no cast, same runtime result) or compare against a named constant. The `SYSTEM_INDEX.get` check at `:126` remains the primary guard. |
| `engine/compliance.ts:762` | `.filter((entry) => (entry.kind as string) === 'spray_stop_breach')` | Compare against the closed `kind` literal type directly, or use the existing typed predicate if one exists, instead of widening to `string`. |
| `engine/scheduler/work-orders.ts:1287,1300` | `.map((order) => order.machineId as string)` / `operatorId as string` | The IDs are branded strings (`core/ids.ts`, `lat.md/core-primitives.md:11`); retain the brand in the mapped type rather than widening to `string`, e.g. map to the specific branded alias. |

These are Low severity: none can produce `undefined` at runtime, and several are
documented defensive checks. They are included for completeness of the
"replace casts with narrowing" sweep.

## 4.5 Discriminated unions that are already used correctly (do not change)

- `isSuccessfulEnvelope` / `isFailedEnvelope` calls in filter/every sites —
  the published narrowing API.
- `ToolEnvelope['phaseClosed']` typed via indexed access at
  `dispatcher.ts:645,708` — precise, no cast.
- `requireToolResultCode(code)` at `dispatcher.ts:601` inside `envelope()` —
  the runtime registry check that backs the closed union.
- `assertSameSystemSet` / `CANONICAL_SYSTEM_ORDER` in `engine/tick.ts` —
  the comparability contract (`lat.md/design-decisions.md#Comparability contracts`).
- `canonicalToolCode` / `classifyToolError` / `DOMAIN_REJECTION_CODES` in
  `tools/tool-codes.ts` — the taxonomy is closed and the message extraction is
  already `errorMessage`.
