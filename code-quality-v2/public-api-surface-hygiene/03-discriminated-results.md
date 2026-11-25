# Step 3 — Preserve discriminated results

This document verifies that public tool responses remain discriminated unions narrowable by the existing predicates and that failures carry typed failure data.

## 3.1 Envelope definition (source-verified)

`src/farmbench/runner/dispatcher.ts`:

- `:321-331` — `ToolFailureData`: optional `reason`, `message`, `tool`, typed `issues` array (`{path, message}`), `harness` flag. This is the structured failure payload.
- `:333-338` — `ToolEnvelope<TData = unknown>`: intersection of `ToolEnvelopeBase` with a two-arm union — `{ ok: true; data: TData }` and `{ ok: false; data: TData & ToolFailureData }`. The `ok` discriminant narrows success vs failure; the failed arm carries the typed failure data.
- `:340-345` — `isSuccessfulEnvelope<TData>`: `envelope is ToolEnvelope<TData> & { ok: true }`, implemented as `envelope.ok === true`.
- `:347-352` — `isFailedEnvelope<TData>`: `envelope is ToolEnvelope<TData> & { ok: false }`, implemented as `envelope.ok === false`.

## 3.2 Publication to the public surface

- `src/farmbench/public/ops-runner.ts:51-55` exports the types `ToolEnvelope`, `ToolFailureData`, `ToolSession` from `../runner/dispatcher.ts`; `:56-63` exports the values `createSession`, `invokeBatch`, `invokeTool`, `isFailedEnvelope`, `isSuccessfulEnvelope`, `sessionState`.
- Reachable from the root via `index.ts:11` → `public/runner.ts:2` → `ops-runner.ts`; the predicates appear in `api-manifest.json:582` (`isFailedEnvelope`) and `:593` (`isSuccessfulEnvelope`).
- `lat.md/public-api.md:13-17` describes exactly this design and links the four dispatcher symbols; the doc and source agree.

## 3.3 Conclusion

The tool envelope is a genuine discriminated union with typed failure data; both narrowing predicates are published and pinned. No regression relative to the documented contract was found. Per operator instruction, no type-level or runtime test was executed; this conclusion is from reading the definitions and their re-export chain.
