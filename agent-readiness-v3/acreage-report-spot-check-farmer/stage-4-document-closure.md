# Stage 4 — Document closure

## Intended behavior

Programme documents should be closable so payments release, and closure should be verifiable on the public tool surface. `lat.md/information-programs.md#Programs` names `programDocumentClosure` as the transitive document-closure helper; `lat.md/compliance-trade.md#Records and logbooks` describes the operations logbook as filed evidence; `lat.md/tool-catalog.md#Money and risk` lists the program and record tools.

## What works now (seed 1)

- `programDocumentClosure` is implemented correctly as a graph walk: it follows `references` from a set of required documents and returns a sorted transitive closure (`src/farmbench/engine/programs.ts#programDocumentClosure:525-540`).
- Document filing is reachable for specialty contracts (`file_specialty_document`, `src/farmbench/tools/registry/markets-specialty.ts:354`) and for compliance reports (`file_report`, `src/farmbench/tools/registry/compliance.ts#complianceToolEntries:437`), and operations evidence can be logged through `file_log_entry` / `get_records_status` (`lat.md/compliance-trade.md#Records and logbooks`).
- FSA payment does not actually require a separate closure action in the current design: a passed election, a filed acreage report, and a passed spot check are sufficient for the Day-215 posting (`src/farmbench/engine/programs.ts#postFsaArcPlc:945-1064`). In the probe, ARC payment posted with no closure-specific call.

## What is broken or missing now

1. **AR-04 (MEDIUM): no public closure tool.** The live tool registry (401 tools) contains no `close_program_documents`, `close_fsa_file`, or equivalent; the only matches are `close_position` (unrelated) and document tools for specialty/compliance. `programDocumentClosure` has no live callers — only its definition and re-exports in `src/farmbench/public/engine.ts:720` and `src/farmbench/public/engine-finance.ts:226`. The documented "closing programme documents so payments release" stage has no exposed action.
2. **`file_report` is not a substitute.** Probe: `file_report({ report_type: 'program_documents', programId: 'eqip' })` returned `OK` with `penaltyCents: 0`, but the handler only recognises compliance requirement ids, NMP, application records and MMP filings (`src/farmbench/tools/registry/compliance.ts:443-500`). It records no programme-document closure and does not touch `programsState`. An agent can be fooled into thinking the file is closed.
3. **Closure is not a payment gate.** `postFsaArcPlc` checks election, filed report, evidence and spot check only (`programs.ts:947-977`); there is no required-document or closure set. `evaluateExtendedProgram` does use `requiredDocuments` for disaster/cost-share applications (`programs.ts#evaluateExtendedProgram:353`), but those are supplied per application, not closed transitively, and the shipped cost-share definitions have `requiredDocuments: []` (`src/farmbench/tools/registry/programs.ts:96,109`). The `MISSING_DOCUMENT` path is reachable only for disaster programmes.
4. **No closure state to inspect.** `get_programs` returns only raw `applications` and `funds` (`src/farmbench/tools/registry/observe.ts:1105-1115`); there is no open/closed document view and no alert for an unclosed file.

## Exact fixes

- Expose a `close_program_documents` tool in `src/farmbench/tools/registry/programs.ts` that calls `programDocumentClosure(requiredDocuments, references)` from `src/farmbench/engine/programs.ts`, records closed document ids on `programsState` (new typed field, not a string key), and returns missing/closed sets. Include an `enablingTool` hint on the relevant `Observation` alert.
- Gate `postFsaArcPlc` on a minimal closure set (for example the filed acreage report and the ARC/PLC election acknowledgement), returning a distinct `DOCUMENTS_NOT_CLOSED` notice instead of silently withholding or paying.
- If document closure is intentionally not a gate, remove the `programDocumentClosure` claim from `lat.md/information-programs.md#Programs` and make `file_report` reject unknown `report_type` values rather than returning a reassuring `OK`.
- Populate `requiredDocuments` and `conflictsWith` for at least one shipped cost-share/disaster definition so the documented document and exclusivity paths have live data.
