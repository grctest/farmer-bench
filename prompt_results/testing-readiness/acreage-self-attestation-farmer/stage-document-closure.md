# Stage: document closure

`programDocumentClosure` must require a recorded field event, not free text.
Docs: `lat.md/compliance-trade.md#Documents and label constraints`,
`lat.md/tool-domains.md#Argument normalization`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `close_program_documents` (`src/farmbench/tools/registry/programs.ts:1291`) |
| Reachable | pass | finance tool entries |
| Executed | pass | closure resolved from `requiredDocuments` + `references` (`:1342-1345`) |
| Effective | **fail** | caller may pass `requiredDocuments`/`documents` that omit `acreage_report`, writing the FSA marker anyway (`:1304-1309`, `:1402-1414`) |
| Observable/recoverable | pass | response echoes `required`, `filedDocuments`, `marker` |
| Settled/durable | pass | marker written to `programsState.applications` |
| Repeatable/economical | pass | once-guard only per programId |

## Per-stage trace

- Definition lookup: `DISASTER_PROGRAMS` / `COST_SHARE_DEFINITIONS` /
  `FSA_PROGRAM_DEFINITION` (`programs.ts:1300-1303`).
- Caller override: `requiredDocuments` from input wins when non-empty
  (`:1304-1309`).
- Acreage backing: applied only when `requiredClosure` includes
  `acreage_report` (`:1346-1356`, `:1372-1381`).
- Closure marker: `programDocsClosedKey(programId || 'custom')` (`:1402`).
- Consumer: `fsaDocumentClosureReady` accepts any marker whose programId is
  `fsa`/`arc_plc*` (`src/farmbench/engine/programs.ts:802-816`), so a
  caller-chosen `programId: 'fsa'` + arbitrary documents satisfies FSA payment
  document readiness.
- Free-text proof: `unbackedCropProofs` only inspects `proof_of_loss:<crop>`
  patterns (`registry/programs.ts:229-251`), so other strings are not checked
  against events.

## Evidence class

source-verified. Runtime "not re-probed".
