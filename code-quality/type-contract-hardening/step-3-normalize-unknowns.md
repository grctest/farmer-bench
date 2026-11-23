# Step 3 — Normalize unknowns

Replace caught-value casts with `errorMessage` so a thrown non-`Error` never
becomes `undefined`. This document records the audit; all replacements are
**proposed** in findings **F-01, F-02, F-09** and are not applied.

## 3.1 The authoritative helper

`src/farmbench/core/errors.ts:165-173`:

```ts
/** Extracts an operator-readable message from an unknown thrown value.
 * Purpose: the single audited `unknown`-to-`string` conversion used by harness
 * fault records, tool-error classification, and tool handler rejections.
 * Owner: the error model. Sync: keep identical to the extraction in
 * `classifyToolError`; never cast a caught value to `Error` at a call site.
 */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
```

Its two intended consumers already use it:
`harnessFaultFrom` (`errors.ts:176-187`, which additionally bounds the stack to
1,024 chars) and `classifyToolError` (`tools/tool-codes.ts:576-590`, which uses
`errorMessage(error)` at `:577`). `lat.md/error-model.md:43` calls it "the single
audited `unknown`-to-`string` extraction shared by fault records, error
classification, and handler rejections, so a thrown non-`Error` never becomes
`undefined`."

## 3.2 F-01 — five direct `(error as Error).message` casts in tool handlers

These are the most severe findings in the whole audit: they contradict the
explicit "never cast a caught value to `Error` at a call site" instruction, and
the failure is silent (`undefined`) rather than a thrown error.

| File | Line | Enclosing code | Proposed replacement |
|---|---|---|---|
| `tools/registry/disaster-aid.ts` | 93 | `catch (error) { return { state, code: 'VALIDATION_ERROR', data: { message: (error as Error).message } }; }` | `data: { message: errorMessage(error) }` + import `errorMessage` from `../../core/errors.ts` |
| `tools/registry/infrastructure.ts` | 110 | same catch/return shape | `errorMessage(error)` + import |
| `tools/registry/infrastructure.ts` | 150 | `data: { assetId, message: (error as Error).message }` | `errorMessage(error)` + import |
| `tools/registry/infrastructure.ts` | 196 | same shape as `:110` | `errorMessage(error)` + import |
| `tools/registry/operations.ts` | 603 | same catch/return shape | `errorMessage(error)` + import |

**Evidence of the failure mode.** `disaster-aid.ts:82-95` calls an engine helper
inside `try`; if that helper throws a string, a number, or a plain object (all
valid `throw` values in JS), `error instanceof Error` is false and the cast
still hands back `.message` → `undefined`. That `undefined` then flows into
`ToolFailureData.message` (`dispatcher.ts:319-328`) and out through
`ToolEnvelope.data`, producing a rejection with no diagnostic. The sibling
handler `advanced-systems.ts:652,954,1094,1354`, `certification.ts:201`,
`compliance.ts:507`, `finance-credit.ts:279,565`, `finance-filings.ts:57,142,257`,
`finance.ts:160,187,223,267,1064,1400,1488`, `info-economy.ts:835,963,1081`,
`insurance.ts:192,415,632,750` already use `errorMessage(error)`, proving the
intended pattern is available in the same directory.

## 3.3 F-02 — 34 inline duplications of `errorMessage`

The same ternary is reimplemented at 34 sites outside `core/errors.ts`. Two
examples:

- `providers/types.ts:133-135`:
  `redactProviderText(error instanceof Error ? error.message : String(error))`
- `season/attempt.ts:142`:
  `const message = error instanceof Error ? error.message : String(error);`

Full cluster list (line numbers from the audit grep):

| Area | Files / lines |
|---|---|
| CLI | `cli/commands/timeline.ts:58`, `cli/commands/verify-run.ts:32`, `season/cli.ts:234,244,262` |
| Engine | `engine/compliance.ts:263`, `engine/crop-operations.ts:611`, `engine/crop-zone-commit.ts:211,303,365,397`, `engine/spatial/grid-tick.ts:851` |
| Providers | `providers/ollama.ts:197`, `providers/session.ts:272,385,426,436,619,672,690`, `providers/types.ts:134` |
| Season | `season/attempt.ts:106,142`, `season/orchestration.ts:290,377,531` |
| Tools | `tools/registry/field-work.ts:923`, `tools/registry/scheduler.ts:1087` |
| Validity | `validity/capabilities.ts:151`, `validity/engine-exploits.ts:65`, `validity/metamorphic.ts:244`, `validity/methodology.ts:177,201`, `validity/nightly-harness.ts:217` |

**Effect.** The behavior is currently identical to `errorMessage`, so this is a
maintenance/coupling risk rather than an active bug: a change to the audited
extraction (for example, to handle a new thrown shape) would leave 34 call sites
behind. The design doc's "single audited" claim is false at the source level.

**Proposed fix.** Replace each ternary with `errorMessage(error)` (or
`errorMessage(cause)` at `season/attempt.ts:106`) and add a type-only import from
`core/errors.ts` where absent. For `tools/registry/scheduler.ts:1087`, where the
ternary is the body of a local helper, either replace the body with
`errorMessage(error)` or re-export the canonical helper and delete the local
duplicate; the same applies to any other local "message of error" helper. Do
**not** change `core/errors.ts:172` itself — it is the canonical definition.

## 3.4 F-09 — caught-value property casts without `errorMessage`

These casts read a property off `unknown` rather than converting to a message,
so `errorMessage` is not a complete replacement; the correct treatment is
`in`-narrowing plus `errorMessage` for any message text.

| File / line | Current | Proposed |
|---|---|---|
| `cli/commands/leaderboard.ts:11` | `(error as { code?: unknown }).code` | The function already checks `typeof error === 'object'` at `:10`; narrow with `'code' in error` and read `error.code`. |
| `cli/commands/leaderboard.ts:13` | `(error as { cause?: unknown }).cause` | Narrow with `'cause' in error` and read `error.cause`; keep the recursion at `:14`. |
| `persistence/archive.ts:116,122` | `(error as { code?: string }).code === 'SQLITE_NOTADB'` | Add a local `errorCode(error): string | undefined` helper using `typeof === 'object' && 'code' in error && typeof error.code === 'string'`; reuse at both lines. |
| `persistence/archive.ts:289` | `error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'EEXIST'` | The `'code' in error` check already narrows; read `error.code` directly and compare to `'EEXIST'` (no cast needed). |
| `persistence/atomic-write.ts:66` | `(error as NodeJS.ErrnoException).code === 'EEXIST'` | Same `errorCode` helper / `in`-narrowing. |
| `season/progress.ts:71` | `error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'ENOENT'` | Drop the redundant cast; compare `error.code` after the `in` check. |
| `providers/types.ts:137,175` | `(error as { status?: unknown })?.status`, `(error as { code?: unknown })?.code` | `readRetryAfterMs` at `:105-110` already demonstrates the `typeof === 'object'` guard; extract a shared `readErrorField(error, key)` and reuse. Also replace `:133-135` with `errorMessage` (F-02). |

`leaderboard.ts` and `providers/types.ts` are the only sites that already
distinguish `null` / non-object before casting; the others cast unconditionally
and are therefore less defensive than the project's own error-model helper.

## 3.5 What not to change

- `core/errors.ts:171-173` — canonical `errorMessage`.
- `core/errors.ts:176-187` — `harnessFaultFrom`, already normalizes with
  `errorMessage` and bounds `stack`; `HarnessFault` (`:155-160`) is the bounded
  typed record the design doc calls for.
- `tool-codes.ts:576-590` — `classifyToolError` already uses `errorMessage` and
  never casts a caught value.
- The one `@ts-expect-error` in `tests/unit/core/ids.test.ts:33` — a negative
  type test, not an unknown-value escape.

## 3.6 Proposed validation after implementation (not run — analysis only)

After applying F-01/F-02/F-09, re-run `bun run types`, `bun run lint`, and the
focused handler tests; add a test that throws a non-`Error` (e.g. `throw 'oops'`)
through each of the five F-01 handlers and asserts the envelope's
`data.message === 'oops'` rather than `undefined`. No such test currently exists
in `tests/unit/tools/` (source-verified by grep); adding one is part of the
proposed fix, not part of this audit.
