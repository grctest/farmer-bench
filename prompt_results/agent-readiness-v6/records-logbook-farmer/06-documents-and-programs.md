# Stage 6 — Documents and programs

**Stage verdict: fully functional technically (source-verified) for the closure path.** `close_program_documents` is exposed, reachable, resolves transitive required-document closures, rejects unbacked acreage/loss proofs, persists closure markers, and is consumed by the FSA payment gate and night notices. One scoped caveat: non-acreage, non-loss document names are caller-asserted, which is the documented design boundary rather than a hidden state path.

## Evidence matrix

| Claim | Public tool / action + schema | Registration & availability | Handler / engine mutation | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Close a programme document set | `close_program_documents`, phase `M/A/E`, domain `finance`; generated schema admits `programId`, `documents`, `requiredDocuments`, `references` | `programs.ts` order 27.4 → registry | resolves definition from `DISASTER_PROGRAMS`/`COST_SHARE_DEFINITIONS`/`FSA_PROGRAM_DEFINITION`, computes `programDocumentClosure`, checks `hasCurrentYearAcreageReport`, `unbackedCropProofs`, `programDocumentClosureStatus`, writes `programDocFiledKey` markers + `program_docs_closed:<id>` | `programsState.applications`; `programDocumentClosure` / `programDocumentClosureStatus` | `finance.ts#deadlinesFromState` adds `fsa_payment` deadline with enabling tool `close_program_documents`; observe alert at `observe.ts:1360/1371` | no fee posted by closure; FSA payment remains Night-owned | `tools/registry/programs.ts#close_program_documents` (1842-2009); `engine/programs.ts#programDocumentClosure`, `#programDocumentClosureStatus`, `#unbackedCropProofs` | source-verified |
| Required-document closure / deadline | `get_nmp_status.requirements`, `get_programs`, `get_upcoming_obligations` | `compliance.ts` 40, observe/finance reads | `complianceRequirements`, `fsaPaymentReadout`, `fsaEligibilityForState` | program markers | deadline wall names `close_program_documents` | `fsaPaymentReadout` withholds ARC payment when benchmark invalid; Night `postFsaArcPlc` settles | `engine/programs.ts#fsaEligibilityForState`; `engine/fsa.ts#fsaPaymentReadout`; `engine/finance/lending-night.ts#postFsaArcPlc` | source-verified |
| Rejection / recovery | `MISSING_DOCUMENT`, `NO_LOSS_RECORD`, `VALIDATION_ERROR` | same | missing rows list `required` and `missing`; FSA additionally requires current-year acreage | unchanged state on rejection | enabling hints | none | `tools/registry/programs.ts#close_program_documents` (1915-1977) | source-verified |
| Night notice deadline mirroring | no tool; Night | `compliance-night.ts#statusNoticesNight` | notices carrying deadlines are mirrored to non-payable scheduled rows; `scheduledDeadline` projects them | `scheduled` rows | observation deadline | none | `engine/finance/compliance-night.ts#statusNoticesNight`; `engine/observe-alerts.ts#scheduledDeadline` | source-verified |

## Complete trace

- **Exposed / reachable:** one registry entry, phase `M/A/E`, domain `finance`, no domain prerequisite. `programId` may be a known id or caller may supply `requiredDocuments` with `references`; `documents` are the filed set.
- **Executed / effective:** the engine computes the transitive closure (`programDocumentClosure`) rather than trusting a caller `requiredDocuments` list when a known programId is used. An `acreage_report` document only counts with a persisted current-year acreage filing; crop proof-of-loss documents require a recorded field event plus acreage (`unbackedCropProofs`). On success the closure marker is written and FSA payment eligibility is unlocked.
- **Observable / recoverable:** `MISSING_DOCUMENT` returns `missing` rows; `NO_LOSS_RECORD` names unbacked crops; the FSA deadline names `close_program_documents` as enabling tool. Retry after filing the missing documents succeeds.
- **Settled / durable:** markers live in `programsState.applications`, survive save/load, and are read by `compliance-night.ts:143` and FSA settlement. No new money is posted by closure itself; FSA payment remains a Night posting keyed by `fsa_paid:<year>:<crop>` and a ledger once-key.
- **Repeatable / economical:** closure is idempotent (marker already present → no duplicate marker). It unlocks an existing payment rather than minting value.

## Scope note

This stage has no independent recordkeeping-economics lever: closing documents changes eligibility for an existing FSA/program payment, not the operations log. The persona uses it to avoid a withheld payment, consistent with the prompt's "documents and programs" stage. No finding raised.
