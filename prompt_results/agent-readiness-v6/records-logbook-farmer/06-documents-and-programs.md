# 06 Documents and programs

Question: do `close_program_documents` and the program status tools close
required documents, enforce deadlines, persist filing evidence and allow
recovery from rejection?

## Public surface

| Tool | Order / phase / domain | Handler / source |
|---|---|---|
| `close_program_documents` | 27.4 / `M/A/E` / finance | `programsToolEntries` (`src/farmbench/tools/registry/programs.ts`) |
| `apply_grant` | 24 / `M/A/E` / programs | same |
| `get_programs` | 30 / `*` / observe | `observeToolEntries` |
| `get_fsa_payment` | ~/`*` / finance (read-only) | `financeToolEntries` |
| `get_disaster_aid_status` | `*` / quotes (read-only) | `quotes.ts` |
| `file_acreage_report` | finance | `financeToolEntries` |
| `file_disaster_aid_documents` | programs/finance | programs/finance entries |

## Trace

1. **Exposed / reachable.** `close_program_documents` is registered once at
   order 27.4, phase `M/A/E`, closed hand-written schema accepting `programId`,
   `requiredDocuments`, `documents`, `references` (plus generated keys).
   No state prerequisite; `get_programs`, `get_fsa_payment` and
   `get_disaster_aid_status` are read-only and phase `*`.
2. **Document closure.** The handler resolves a known programme definition
   (`DISASTER_PROGRAMS`, `COST_SHARE_DEFINITIONS`, `FSA_PROGRAM_DEFINITION`)
   or falls back to the caller's `requiredDocuments`; expands required
   documents through `programDocumentClosure(requiredDocuments, references)`.
   - A caller document literal cannot satisfy `acreage_report` unless
     `state.programsState.applications` holds a current-year acreage report
     key (`hasCurrentYearAcreageReport`).
   - Crop proof-of-loss literals matching `proof_of_loss[:/_]<crop>` are
     refused (`NO_LOSS_RECORD`) unless there is a current-year field event and
     a filed acreage report for that crop (`unbackedCropProofs`).
   - Required closure still incomplete → `MISSING_DOCUMENT` with
     `{required, missing, filedDocuments, closed:false}`.
   - FSA/ARC closure additionally refuses without a current-year acreage report
     (`MISSING_DOCUMENT`, `missing:['acreage_report']`).
   - On success persists `program_docs_closed:<programId>` and
     `program_doc_filed:<doc>` markers in `programsState.applications`.
   `references` maps a document id to its prerequisite document ids so the
   transitive closure is evaluated.
3. **Deadlines.** `apply_grant` enforces the published Sep 16–Dec 11 signup
   window for ARC/PLC elections after the legacy day-30 election (via
   `fsaElectionDeadlineFor`); `programSignupWindow` and `electionDeadlineDay`
   are published by `get_upcoming_obligations`; FSA acreage-report day 137 is
   published by `upcomingNamedDeadlines` and the compliance filing schedule.
   `close_program_documents` itself does not re-check the FSA payment window;
   the FSA month-10 payment deadline is a named deadline (`fsa_payment` →
   `close_program_documents`) in `get_upcoming_obligations`.
4. **Persisted filing evidence.** `file_acreage_report` writes an
   `acreage_report:<year>:<crop>:<acres>[:<day>]` key via
   `financeToolEntries`; `file_disaster_aid_documents` writes the filed
   document marker; the FSA document closure route requires the persisted
   acreage report. The programme/KC document string itself is only a caller
   label unless it is an acreage or crop proof-of-loss doc.
5. **Observation / readouts.** `get_programs` derives FSA eligibility, filed
   acreage, payments and deadlines from `fsaEligibilityForState` and
   `fsaPaymentReadout`; `get_fsa_payment` publishes advisory
   `receivableValuation`; `get_disaster_aid_status` publishes filed documents,
   required documents, recovery cap, loss day and claimed flag. None settles.
6. **Rejection recovery.** `MISSING_DOCUMENT` lists exactly which documents
   are missing and which were accepted; `NO_LOSS_RECORD` names the unbacked
   crops. A retry with the missing document or after filing the acreage report
   succeeds; the closure marker is idempotent (`applications.includes(marker)`).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed: single entry + schema | `programsToolEntries` order 27.4 | source-verified |
| Reachable: no prerequisite, `M/A/E` | `availableToolsForState` | source-verified |
| Executed: closure resolved from state | `programDocumentClosure`, `hasCurrentYearAcreageReport`, `unbackedCropProofs` | source-verified |
| Effective: proof of loss not self-attested | `NO_LOSS_RECORD` gate | source-verified |
| Effective: deadline enforcement | `apply_grant` signup window; `fsaElectionDeadlineFor`; deadline rows | source-verified |
| Settled: persisted markers | `program_docs_closed:<id>`, `program_doc_filed:<doc>` | source-verified |
| Observable: readouts | `get_programs`, `get_fsa_payment`, `get_disaster_aid_status` | source-verified |
| Recoverable: structured rejection + retry | `MISSING_DOCUMENT`/`NO_LOSS_RECORD` payloads | source-verified |
| Caller cannot self-attest non-acreage documents | **partial** — only acreage and `proof_of_loss*` are state-backed; other required doc names are caller strings | source-verified |
| Runtime behaviour | not re-probed | — |

## Notes

- For non-FSA programmes (disaster aid, cost-share) most required documents are
  accepted as caller literals; only `acreage_report` and `proof_of_loss*`
  patterns are state-backed. This is a bounded weakness but not a direct
  money-mint: the actual payouts (`postFsaArcPlc`, `crpRentalNight`,
  `evaluateDisasterAid`) re-check state in their own paths.
- `close_program_documents` requires `programId` to match a definition for
  known documents; an unknown `programId` with a caller-supplied
  `requiredDocuments` closes a custom set with a `program_docs_closed:custom`
  marker. Low risk.

## Stage verdict

**Functional.** Required-document closure is state-backed at the decisive
points (acreage report, crop proof-of-loss), deadlines are enforced by the
apply paths, and rejections are specific and retryable. Document-name labels
outside those points remain caller-supplied (Minor observation).

---

**Post-remediation (2026-12-31):** No open findings in this stage; unchanged.
