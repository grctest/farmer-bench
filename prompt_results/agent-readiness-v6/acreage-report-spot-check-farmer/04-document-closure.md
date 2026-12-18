# Stage 4 — Document closure (known programId, transitive closure, missing docs, payment release)

**Stage verdict: Partially functional.** The FSA closure gate is live, state-backed and actually read before payment. The advertised transitive-closure input `references` is accepted by the handler but absent from the exported provider schema, so that capability is unreachable from the public surface (ACR-04).

Evidence basis: source-only; seed `1`, standard ruleset, canonical opening, 365-day horizon recorded for reference. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence | Evidence class |
|---|---|---|---|
| Exposed | ✔ except `references` | `close_program_documents` registered once (`programs registry:1842-1845`, finance domain, phase `M/A/E`, order 27.4). Static export admits `programId`, `documents`, `requiredDocuments` and aliases; **`references` is absent**, although the handler reads `input['references']` (`:1879-1891`). | source-verified |
| Reachable | ✔ | No `available`/`prerequisite` gate; phase M/A/E; no cash precondition. `requiredDocuments` may be caller-supplied when no known `programId` is given (`:1855-1877`). | source-verified |
| Executed | ✔ | `programDocumentClosure` (`programs.ts:788-803`) computes a visited-set BFS over `requiredDocuments` + `references`; cycles terminate; `programDocumentClosureStatus` (`:861-878`) computes required/missing/complete. `unbackedCropProofs` (`programs registry:474-497`) rejects `proof_of_loss:` names without a current-year field event + acreage report. | source-verified |
| Effective | ✔ | A current-year `acreage_report:` marker is required for the FSA path (`:1903-1906, 1926-1936, 1955-1977`); `program_doc:` and `program_docs_closed:<programId>` markers are written (`:1978-1990`). Caller document names alone cannot satisfy `acreage_report`, but other named documents are self-attested by `documents` (source-verified, bounded by scope). | source-verified |
| Observable / recoverable | ✔ / partial | Rejections are `MISSING_DOCUMENT` with `required`/`missing`/`filedDocuments` (`:1942-1953`) or `NO_LOSS_RECORD` (`:1915-1925`); success returns `marker`, `closed: true`, `required`, `filedDocuments` (`:1991-2007`). No enablingTool on the FSA-doc notice (`programs.ts:1616-1629`). | source-verified |
| Settled / durable | ✔ / none | Closure writes markers only; no fee or cash posting. Payment release is separately enforced by `fsaDocumentClosureReady` (`programs.ts:826-840`) inside `postFsaArcPlc` (`:1615-1631`), so an election or bare acreage key cannot release payment. Marker is checked before the cash posting. | source-verified |
| Repeatable / economical | ✔ / not verifiable | Re-closing the same program does not duplicate the marker (`applications.includes(marker)` guard at `:1989`); `assertProgramsState` rejects duplicate application strings (`invariants-extra.ts:1976-1988`). | source-verified / not re-probed |

## Complete trace

- **Public tool and exact schema:** `close_program_documents` / finance / M-A-E. Handler keys: `programId`, `requiredDocuments[]`, `documents[]`, `references` map<string, string[]>. Provider schema: all except `references` (ACR-04). No hand-written `inputSchema`; generated via `fallbackInputSchema` (`registry.ts:435-465`) with `mutationToolArgKeys` (`:392-413`). `REQUIRED_TOOL_ARGS` has no entry, so an empty call reaches the handler's `VALIDATION_ERROR` rather than a named path.
- **Registration / availability:** `programsToolEntries` → `TOOL_REGISTRY`; `providerVisibleTools` admits it; no domain prerequisite.
- **Handler → engine mutation:** `programs registry:1848-2009` → `programs.ts#programDocumentClosure`, `#programDocumentClosureStatus`, `#programDocFiledKey`, `#programDocsClosedKey`, `#filedProgramDocuments`, `#unbackedCropProofs`; `compliance.ts#complianceFiledDay` for year scoping.
- **Scheduler / Night caller:** the marker is consumed at Night by `postFsaArcPlc` (`programs.ts:1615`) via `fsaDocumentClosureReady` (`:826-840`), reached from `settlementSweepsNight` (`lending-night.ts:129`). A withheld FSA payment for missing docs posts one `FSA_DOCUMENTS_INCOMPLETE` notice (`:1616-1629`).
- **Persisted state / invariants:** `programsState.applications` gains `program_doc:<doc>` and `program_docs_closed:<programId>`. `fsaDocumentClosureReady` accepts `fsa`, `arc_plc`, `arc_plc:*` or any `<x>:<crop>` ending in the crop (`:834-838`) — a permissive suffix match, but the marker is still only written by this handler.
- **Observation / alert:** `get_programs` publishes `documentsComplete` via `fsaPaymentReadout` (`observe.ts:1336-1342`; `fsa.ts:97, 127`), enabling an agent to see the gate before day 215.
- **Ledger / NAV:** none at closure; no receivable created.
- **Exact source symbols:** `src/farmbench/tools/registry/programs.ts#programsToolEntries` (`close_program_documents` at 1842), `src/farmbench/engine/programs.ts#programDocumentClosure`, `#programDocumentClosureStatus`, `#fsaDocumentClosureReady`, `#programDocsClosedKey`, `#programDocFiledKey`, `#filedProgramDocuments`.

## Scope notes

- Caller-supplied `documents` can self-attest arbitrary non-FSA document names; for FSA specifically, `acreage_report` is counter-checked against a persisted current-year report (`:1926-1936`), and crop proof-of-loss names are counter-checked by `unbackedCropProofs` (`:1911-1925`). This matches the design intent that caller names alone cannot fabricate FSA evidence (source-verified).
- `references` has no explicit size/depth cap in `programDocumentClosure`, but the visited set makes cycles terminate. Because the argument is not advertised, the practical risk is low; the finding is the unreachable capability, not a crash.

## Findings and fixes

See [findings-and-fixes.md](findings-and-fixes.md): ACR-04.
