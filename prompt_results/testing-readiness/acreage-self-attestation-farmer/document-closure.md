# Document closure

**Verdict: partially guarded.** The authoritative proof-of-loss check is state-bound, but a non-proof document string can self-attest the FSA closure marker.

## Intent

`lat.md/information-programs.md#Programs` says crop-specific proof-of-loss documents require a recorded field event and filed acreage; prompt §3.2 requires `programDocumentClosure` to require a recorded event, not free text.

## Reality (source-verified)

- `src/farmbench/engine/programs.ts:539-554` — `programDocumentClosure(requiredDocuments, references)` is a pure transitive closure over ids; it has no notion of a recorded event.
- `src/farmbench/engine/programs.ts:612-629` — `programDocumentClosureStatus` is complete when every required id is in `filedDocuments`.
- `src/farmbench/tools/registry/programs.ts:1016-1129` — `close_program_documents` has **no `inputSchema`**; it reads caller `requiredDocuments`, `references`, `documents` (`:1030-1066`), writes `programDocFiledKey(document)` for each caller string and `programDocsClosedKey(programId)` on complete closure (`:1105-1110`).
- `src/farmbench/tools/registry/programs.ts:221-244` — `unbackedCropProofs` applies the field-event/filed-acreage check **only** to ids matching `/proof_of_loss[:/]([a-z][a-z0-9_]*)/`.
- `src/farmbench/engine/programs.ts:577-591` — `fsaDocumentClosureReady(applications, crop)` returns true for a `program_docs_closed:fsa`/`arc_plc:*` marker regardless of how it was produced.
- `src/farmbench/runner/tool-validation.ts:54-57` — `validateToolArgs` returns `{ok:true}` when a tool has no schema, so arbitrary keys pass the boundary.

## Observed

Source-verified: with `programId:'fsa'`, `requiredDocuments:['any-id']`, `documents:['any-id']`, closure is complete, no crop proof id is matched, and the FSA closure marker is written without a recorded field event. FSA payment still fails the acreage spot check, so this is a gate-hygiene defect rather than a mint.

## Classification

**Partially guarded / Medium.** Fix in `findings-and-fixes.md`.
