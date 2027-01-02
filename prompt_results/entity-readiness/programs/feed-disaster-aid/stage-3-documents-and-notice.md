# Stage 3 — Documents and notice

## Scope

The required document ids and 30-day notice window are enforced before a filing is
accepted.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tools | `file_disaster_aid_documents`; `claim_disaster_aid`; `get_disaster_aid_status` | `tools/registry/logistics.ts` (2304); `tools/registry/disaster-aid.ts` (88); `tools/registry/quotes.ts` (953) | source-verified |
| Document vocabulary | closed ids `feed_inventory`, `pasture_records`, `loss_evidence` | `engine/disaster-aid.ts#DISASTER_AID_DOCUMENT_IDS` (47–52), `#REQUIRED_AID_DOCUMENTS` (57–58) | source-verified |
| Kind document rule | feed → `feed_inventory`+`loss_evidence`; grazing → `pasture_records`+`loss_evidence` | `engine/disaster-aid.ts#aidRequiredDocuments` (265–270) | source-verified |
| Filing gate | unknown id → `VALIDATION_ERROR`; missing any of **all three** `REQUIRED_AID_DOCUMENTS` → `MISSING_DOCUMENT` | `tools/registry/logistics.ts` (2336–2342, 2361–2370) | source-verified |
| Claim gate | unknown document → `MISSING_DOCUMENT`; filing/document mismatch → `UNVERIFIED_DOCUMENT` | `engine/disaster-aid.ts#evaluateDisasterAid` (445–478) | source-verified |
| Claim document rule | `requiredDocuments` filtered to `loss_evidence` + `KIND_DOCUMENTS[kind]` (two ids) | `tools/registry/disaster-aid.ts` (157–161) | source-verified |
| Notice clock | `claimNoticeMet(lossDay, filedDay, 30)` using persisted filing days | `engine/disaster-aid.ts` (417–444); `engine/non-crop-insurance.ts#claimNoticeMet` (101–115) | source-verified |
| Filing day | clock owns `filedDay`; caller `filedDay` is discarded by the tool | `tools/registry/logistics.ts` (2372–2379); `engine/disaster-aid.ts#recordAidFiling` (124) | source-verified |
| Notice disclosure | `daysToNoticeDeadline` only for filed events with complete documents | `engine/disaster-aid.ts#disasterAidStatus` (320–347) | source-verified |
| Night caller | none (documents are pre-claim state only) | — | source-verified |
| Ledger effect | none; a late/missing document posts nothing | `tools/registry/disaster-aid.ts` (186–249) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Unknown document ids rejected | **Pass** — closed `DISASTER_AID_DOCUMENT_IDS` filter | source-verified |
| Document list matches between filing and claim | **Fail** — filing requires 3 ids; claim/status require 2 (FD-04) | source-verified |
| 30-day notice enforced before a claim pays | **Pass** — `LATE_NOTICE` → `DEADLINE_PASSED`; `reportedDay` ignored | source-verified |
| 30-day notice enforced before a filing is accepted | **Fail** — `file_disaster_aid_documents` accepts a late filing; only the claim rejects it | source-verified |
| Caller cannot backdate `filedDay` | **Pass** — tool writes `state.clock.day` | source-verified |
| Re-filing cannot shorten the notice interval | **Pass** — earliest `filedDay` kept; shorter gap returns original state (FD-01 resolved) | source-verified |
| Notice deadline observable before filing | **Fail (mitigated)** — status hides unfiled events (FD-05); observation slice exposes them via `disasterRecoveryView` | source-verified |

## Outcome

**Partial.** The 30-day notice is genuinely enforced on the payment path and the
earliest-filed-day rule blocks notice laundering. Two defects remain: the filing tool
demands a superset of the documents that status/claim require (FD-04), and the dedicated
status tool cannot show an active event's notice deadline until a filing already exists
(FD-05).


## Post-remediation status

FD-04 and FD-05 are implemented and verified; see findings-and-fixes.md implementation status.
