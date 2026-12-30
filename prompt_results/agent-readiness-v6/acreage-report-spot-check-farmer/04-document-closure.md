# 04 — Document closure

## Scope

`close_program_documents` accepts a known `programId` or explicit `requiredDocuments`, plus `documents` and `references`. Trace transitive closure, missing-document rejection, filed/closed markers, duplicate IDs, and whether any settlement path actually requires the closure marker before releasing payment.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Exposed | one registry entry, domain `finance`, action `close_program_documents`, phase `M/A/E`, generated fallback schema | `src/farmbench/tools/registry/programs.ts:1836` | `source-verified` |
| Inputs | `programId`; `requiredDocuments`; `documents`; `references`; all in schema via `COMMON_TOOL_ARG_KEYS` (`programId`, `requiredDocuments`, `documents`, `references`) | `input-schema-fallbacks.ts` lines 1111–1259, 1392+ | `source-verified` |
| Known-definition lookup | `DISASTER_PROGRAMS[programId] ?? COST_SHARE_DEFINITIONS[programId] ?? FSA_PROGRAM_DEFINITION[programId]`; `arc_plc` requires `['acreage_report']` | `programs.ts:1845–1856`; `FSA_PROGRAM_DEFINITION` line 172 | `source-verified` |
| Transitive closure | `programDocumentClosure` walks `references` breadth-first with a `visited` set → acyclic-safe | `src/farmbench/engine/programs.ts:788` | `source-verified` |
| Reference size bound | no cap on supplied reference graph size/shape (other than the 64 KiB arg boundary) | `programs.ts:786–803` | `source-verified` (F-17, Low) |
| Missing-document rejection | `programDocumentClosureStatus` computes `missing`; returns `MISSING_DOCUMENT` with `required/missing/filedDocuments` | `programs.ts:861`; registry `programs.ts:1885–1903` | `source-verified` |
| Acreage-report evidence | `hasCurrentYearAcreageReport` gates the `acreage_report` document; FSA markers (`fsa`, `arc_plc`, `arc_plc:*`) additionally require a current-year report | registry `programs.ts:1877–1945` | `source-verified` |
| Fabricated documents (F-05) | caller-supplied `documents` strings are persisted directly as `program_doc:<string>` with no state backing; only `proof_of_loss*` has a coarse `unbackedCropProofs` check (any field event + filed acreage for that crop) | registry `programs.ts:1867–1875`, `1972–1985` | `source-verified` |
| Marker writer | `programDocsClosedKey(programId)` appended only if not already present | registry `programs.ts:1972–1980`; engine `programs.ts:806` | `source-verified` |
| Marker bypass (F-04) | `fsaDocumentClosureReady` accepts `program_docs_closed:<anything>:<crop>` (suffix branch) and any `arc_plc*` marker regardless of crop; markers are **not year-scoped** | engine `programs.ts:826–839` | `source-verified` |
| Payment gate consumer | `postFsaArcPlc` withholds payment with `FSA_DOCUMENTS_INCOMPLETE` when `!fsaDocumentClosureReady(apps, crop)`, so the marker *is* read before release | engine `programs.ts:1615–1630` | `source-verified` |
| Repeat call (F-06) | `docsToPersist` is appended again on a retry; duplicate `program_doc:` strings trip `assertProgramsState`'s unique-application rule | registry `programs.ts:1973–1982`; `invariants-extra.ts:2280`; dispatcher commits through `assertStateInvariants` (`dispatcher.ts:1660`) | `source-verified` |
| Marker uniqueness | closure marker itself is deduped (`applications.includes(marker)`), but `program_doc:` entries are not | registry `programs.ts:1976–1981` | `source-verified` |
| Ledger / NAV | closure writes no ledger entry | n/a | `source-verified` |

## Verdict for this stage

**Partially functional.** The transitive closure, missing-document rejection, and payment-gate read all work. Three defects undermine the gate:

- **F-04 (High):** `fsaDocumentClosureReady` accepts `program_docs_closed:<anything>:<crop>` and any `arc_plc*` marker without checking crop or year, so an unrelated closure marker releases the FSA document gate — and a marker written in year 0 satisfies the year-1 gate forever, because the marker has no year component.
- **F-05 (Medium):** a caller can fabricate arbitrary filed-document evidence by passing `documents:['x']` and `requiredDocuments:['x']`; the handler persists those exact strings. Only the `acreage_report` and `proof_of_loss*` names are cross-checked (and the proof check is coarse).
- **F-06 (Medium):** `close_program_documents` is not idempotent. Calling it twice (or closing two document sets that share a document) appends duplicate `program_doc:` entries; the dispatcher's invariant check then rejects the commit with `VALIDATION_ERROR / INVARIANT_VIOLATION` instead of a clean idempotent or `MISSING_DOCUMENT`/`ALREADY_FILED` response.

## Trace notes

- `fsaDocumentClosureReady` also accepts the plain `fsa` / `arc_plc` markers; those paths do require a current-year acreage report, so the loophole is specifically the `:crop` suffix branch and the year-blind marker.
- The FSA payment notice code (`FSA_DOCUMENTS_INCOMPLETE`) is not in `NOTICE_TOOL_BY_CODE`, so the alert has no structured enabling tool even though the message text names `close_program_documents` (F-09).
- Evidence class: `source-verified`; runtime path not re-probed.

