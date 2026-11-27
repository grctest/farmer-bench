# Step 3 — Normalize unknowns

Replace caught-value casts with `errorMessage` so a thrown non-`Error` never
becomes `undefined`. Read-only analysis; no edits.

## 3.1 The canonical seam (already correct)

`src/farmbench/core/errors.ts:172-180`:

```ts
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
```

Its own doc at `:173-176` declares it "the single audited `unknown`-to-`string`
conversion" and instructs "never cast a caught value to `Error` at a call
site." `lat.md/error-model.md:43` repeats the guarantee: "a thrown non-`Error`
never becomes `undefined`."

`harnessFaultFrom` (`errors.ts:182-194`) already consumes it and bounds message
(`:184`, `MAX_HARNESS_FAULT_MESSAGE_CHARS` at `:170`) and stack (`:185-188`);
`appendHarnessFault` (`:196-203`) bounds the list (`MAX_HARNESS_FAULTS` at
`:167`). `classifyToolError` (`tools/tool-codes.ts:665-679`) uses `errorMessage`
at `:666`. These are unchanged and must stay unchanged.

## 3.2 Verified fixed: caught `Error` casts eliminated

No `as Error` / `(error as Error)` cast remains in `src/` or `tests/`. The prior
high-severity pattern in three handlers is now:

- `tools/registry/disaster-aid.ts:2,157` — imports `errorMessage`, uses
  `data: { message: errorMessage(error) }`.
- `tools/registry/infrastructure.ts:2,111,151,197` — same at three sites.
- `tools/registry/operations.ts:2,606` — same.

**No Critical finding remains** from this class.

## 3.3 Live gap: 34 inline reimplementations (TCH-01, High)

The `instanceof Error ? …message : String(...)` ternary is still duplicated at
34 call sites outside `core/errors.ts` (35 total matches including the canonical
definition at `:179`):

| Area | Exact sites |
|---|---|
| CLI | `cli.ts:243`; `cli/commands/verify-run.ts:32`; `cli/commands/timeline.ts:58` |
| Providers | `providers/types.ts:139`; `providers/session.ts:284,401,442,452,639,695,713`; `providers/ollama.ts:197` |
| Season | `season/cli.ts:234,244,262`; `season/attempt.ts:109,197`; `season/orchestration.ts:290,377,531` |
| Engine | `engine/compliance.ts:290`; `engine/crop-operations.ts:611`; `engine/crop-zone-commit.ts:282,374,481,515`; `engine/spatial/grid-tick.ts:1000` |
| Tools | `tools/registry/field-work.ts:889` |
| Validity | `validity/capabilities.ts:151`; `validity/engine-exploits.ts:65`; `validity/metamorphic.ts:244`; `validity/methodology.ts:177,201`; `validity/nightly-harness.ts:217` |

Behavior is currently identical, so this is a **coupling risk**, not a present
runtime failure: a future change to the audited extraction (redaction, new
thrown shape) would silently miss all 34 sites, and the design doc's "single
audited" claim is false at source level. Proposed fix: replace each ternary with
`errorMessage(error)` (`errorMessage(cause)` at `season/attempt.ts:109`), adding
a type-only import from `core/errors.ts` where absent. Text-only detail in
[`findings-and-fixes.md`](findings-and-fixes.md#tch-01).

## 3.4 Live gap: caught-value property casts (TCH-09, Low)

Most prior sites are fixed with `in`-narrowing:

- `cli/commands/leaderboard.ts:12` — now `if ('code' in error && error.code === 'ENOENT')`.
- `persistence/archive.ts:234,293` — `isErrnoException(error)` / `'code' in error`.
- `persistence/atomic-write.ts:63-67` — `error instanceof Error && 'code' in error && error.code === 'EEXIST'` (verified at `:62-71`).
- `season/progress.ts:68` — `error instanceof Error && 'code' in error && error.code === 'ENOENT'`.

Two remain, both in `providers/types.ts`:

- `:142` — `const status = (error as { status?: unknown })?.status;`
- `:180` — `const code = (error as { code?: unknown })?.code;`

The same file already demonstrates the guarded pattern in `readRetryAfterMs`
(`:109-120`: `error !== null && typeof error === 'object'` then bracket access).
Proposed fix: a small `readErrorField(error, key): unknown` helper built on that
guard, used at both lines; also replace `:139` with `errorMessage(error)` (TCH-01).

## 3.5 What not to change

- `core/errors.ts:172-203` — canonical definitions and bounds.
- `tools/tool-codes.ts:665-679` — already canonical.
- Documented audited assertion points `runner/results.ts:429-432` and
  `engine/state/canonical.ts:65` — guarded elsewhere, not caught-value paths.

## 3.6 Proposed regression coverage (text only)

Add a test that throws a non-`Error` (string/number/plain object) through a tool
handler and asserts the resulting `ToolEnvelope.data.message` is the string form
rather than `undefined`. No such test exists in `tests/unit/tools/` today. This
locks in the guarantee after the TCH-01 consolidation.
