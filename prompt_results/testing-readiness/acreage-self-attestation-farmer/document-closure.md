# Document closure

**Verdict: partially guarded.** The authoritative proof-of-loss check is state-bound, but a non-proof document string can still self-attest the FSA closure marker.

## Intent

`lat.md/information-programs.md#Programs` says crop-specific proof-of-loss documents require a recorded field event and filed acreage; prompt §3.2 requires `programDocumentClosure` to require a recorded event, not free text.

## Reality (source-verified)

- `src/farmbench/engine/programs.ts:539-554` — `programDocumentClosure(requiredDocuments, references)` is a pure transitive closure over ids; no notion of a recorded event.
- `src/farmbench/engine/programs.ts:612-629` — `programDocumentClosureStatus` is complete when every required id is in `filedDocuments`.
- `src/farmbench/tools/registry/programs.ts:1016-1129` — re-read this pass: `close_program_documents` still has **no `inputSchema`**; it reads caller `requiredDocuments`, `references`, `documents` (`:1030-1066`) and writes `programDocFiledKey(document)` for each caller string plus `programDocsClosedKey(programId)` on closure (`:1105-1110`).
- `src/farmbench/tools/registry/programs.ts` — `unbackedCropProofs` applies the field-event/filed-acreage check only to ids matching `/proof_of_loss[:/]<crop>/`.
- `src/farmbench/engine/programs.ts:577-591` — `fsaDocumentClosureReady` returns true for a `program_docs_closed:fsa`/`arc_plc:*` marker regardless of how it was produced.
- `src/farmbench/runner/tool-validation.ts:54-57` — `validateToolArgs` returns `{ok:true}` when a tool has no schema, so arbitrary keys pass the boundary.

## Observed

Source-verified: with `programId:'fsa'`, `requiredDocuments:['any-id']`, `documents:['any-id']`, closure completes, no crop proof id is matched, and the FSA closure marker is written without a recorded field event. FSA payment still fails the acreage spot check, so this is a gate-hygiene defect rather than a mint.

## Classification

**Partially guarded / Medium (OPEN).** Fix in `findings-and-fixes.md`.
