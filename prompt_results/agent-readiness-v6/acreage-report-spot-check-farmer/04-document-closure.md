# Stage 4 — Document closure

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger / NAV / invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `close_program_documents`: `programId` or `requiredDocuments`, `documents`, `references` (`tools/registry/programs.ts:1274-1317`) | order 27.4, phase `M/A/E`, domain finance (`1268-1271`) | Definition lookup `DISASTER_PROGRAMS ?? COST_SHARE_DEFINITIONS ?? FSA_PROGRAM_DEFINITION`; FSA required = `[acreage_report]` (`programs.ts:158-171`) | Returns `required/missing/filedDocuments/closed/marker` | — | source-verified | Pass (exposure) |
| Executed | Unknown program + empty required ⇒ `VALIDATION_ERROR` (`1287-1297`); incomplete ⇒ `MISSING_DOCUMENT`, state unchanged (`1343-1355`) | — | `programDocumentClosureStatus` → `programDocumentClosure` transitive closure with visited set (`engine/programs.ts:720-735`) — cycles terminate | Missing list published | — | source-verified | Pass (closure math) |
| Effective | **Caller list self-certifies**: `filedDocuments = [...filedProgramDocuments(applications), ...documents]` same call (`1334-1337`); `documents` are caller strings filtered only for non-empty (`1312-1317`) | — | Only exception: documents matching `proof_of_loss:<crop>` require field event + filed acreage (`unbackedCropProofs:255-278`, rejection `NO_LOSS_RECORD:1323-1333`) | — | Marker `program_docs_closed:<programId\|custom>` + `program_doc:<doc>` keys appended (`1356-1379`); duplicates in `documents` append duplicate filed keys (marker deduped, doc keys not) | source-verified | **Fail**: arbitrary `documents:['acreage_report']` closes FSA set (91-A07) |
| Effective (settlement) | — | — | Night gate `fsaDocumentClosureReady(apps, crop)` (`programs.ts:1465-1481`) accepts marker programId `fsa`, `arc_plc`, `arc_plc:*`, or any ending `:<crop>` (`758-772`) | Withhold notice `FSA_DOCUMENTS_INCOMPLETE` names `close_program_documents` | Payment requires marker — gate is live | source-verified | Pass (gate live) / Fail (fabricable) |
| Observable | Deadlines point here: payment deadline enabling tool `close_program_documents` (`finance.ts:230`, `observe.ts:1363`) | — | — | — | No invariant bounds marker/doc-key counts | source-verified | Partial |

## Trace

`close_program_documents` → closure computation → same-call caller documents merged into filed set → marker persisted in `applications` → read at day 215 by `fsaDocumentClosureReady`. References graph is cycle-safe (visited set) but unbounded in size (no cap in handler `1298-1311`). The marker is therefore an attestation that the *caller asserted* the set, not engine-verified evidence — except loss-proof documents.

Findings: 91-A07, 91-A12.
