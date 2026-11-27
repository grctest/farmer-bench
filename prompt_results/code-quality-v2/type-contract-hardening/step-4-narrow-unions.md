# Step 4 — Narrow unions

Use existing discriminators and helper predicates instead of casts.

## Source-verified discriminated envelope

`src/farmbench/runner/dispatcher.ts:310-350` defines `ToolEnvelopeBase` plus `ok: true`/`ok: false` arms; `isSuccessfulEnvelope` (`:353-357`) and `isFailedEnvelope` (`:360-364`) are type predicates. `envelope()` (`:618-653`) takes a loose `code: string` and calls `requireToolResultCode(code)` at `:631`, then builds both arms from one shared `fields` object so no whole-object `as` assertion is needed (`:650-652` has only a deliberate failure-data intersection cast).

## Source-verified closed code union

`src/farmbench/tools/tool-codes.ts:31-56,83-102,149,664` compose `ToolResultCode` from canonical, boundary, handler and protocol code literal unions. `isKnownToolCode` (`:905-913`) is the runtime predicate; `requireToolResultCode` (`:881-886`) throws `TypeError` on an unregistered code. The dispatcher uses both at `dispatcher.ts:625,631` and `:1457`.

`canonicalToolCode` (`:897-902`) deliberately returns `CanonicalToolErrorCode | string` — effectively `string`; its own doc comment (`:888-896`) says callers needing a closed union must use `requireToolResultCode`. This is a documented narrowing seam, not a defect, and no caller was found relying on the wide return for a closed branch.

## Source-verified caught-error classifier

`src/farmbench/tools/tool-codes.ts:941-955` classifies `HarnessError` → `HARNESS_ERROR` (`harness: true`), `FarmBenchValidationError` → `VALIDATION_ERROR` (`harness: false`), other `FarmBenchError` → its own `code`, and everything else → `HARNESS_ERROR`. The dispatcher calls it at `:1440` and records a bounded harness fault when `classified.harness` (`:1441-1443`).

## Verdict

No union-narrowing cast was found in the sampled seams. The one change proposed in this audit is the local narrowing at `quotes.ts:569` (F1), which is an `undefined` union rather than a result-code union.
