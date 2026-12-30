# Aid documents

## Scope

`evaluateDisasterAid` must require its own notice, documents and acre cap.

## Design expectation

- `lat.md/information-programs.md#Programs` — feed/grazing aid uses `evaluateDisasterAid` with current-event checks, 30-day notice, known-document and acre-cap validation, shared pools and a 45-day receivable lag.
- `lat.md/information-programs.md#Insolvency and support` — failures are observable through notices/readouts; documents cannot self-attest.

## Source path checked

- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`, `#aidRequiredDocuments`, `#REQUIRED_AID_DOCUMENTS`, `#DISASTER_AID_NOTICE_DAYS`.
- `src/farmbench/engine/disaster-aid.ts#disasterAidStatus`.
- `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`.
- `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid`.

## Runtime probe (seed 1)

| Probe | Result |
|---|---|
| Missing required document (`loss_evidence`) | `MISSING_DOCUMENT` |
| Calling `evaluateDisasterAid` with a no-document filing and caller `requiredDocuments: []` / `filedDocuments: []` | `OK` + `paymentCents: 120,000` |
| `get_disaster_aid_status` for `feed` | `requiredDocuments: ['feed_inventory','loss_evidence']` |
| `file_disaster_aid_documents` with those two documents | `MISSING_DOCUMENT`, missing `['pasture_records']` |
| 30-day notice window | `LATE_NOTICE` from engine test suites; caller `reportedDay` is ignored and the persisted filing day owns the clock |

## Assessment

The public tool path is protected: `claim_disaster_aid` requires a state-backed filing, `file_disaster_aid_documents` validates event linkage, acreage, loss day and the full document set, and `evaluateDisasterAid` enforces the 30-day notice, acre cap and shared recovery ceiling.

Two hardening gaps remain:

1. `evaluateDisasterAid` itself does not derive the required-document set from `input.kind`; it checks only the caller-supplied `input.requiredDocuments` and `input.filedDocuments`. A direct engine caller (or a future tool that passes a mismatched list) can pass `requiredDocuments: []` with an empty-document filing and be paid `OK` 120,000c.
2. `file_disaster_aid_documents` requires the union `REQUIRED_AID_DOCUMENTS` (feed + pasture + loss), while `get_disaster_aid_status` and `aidRequiredDocuments(kind)` advertise only the kind-specific pair. A farmer following the published readout is rejected for the other kind's document.

## Verdict

**Pass for the public tool path, with a defense-in-depth gap and a readout/filing inconsistency.** The notice, acreage and event checks hold; the engine function should not trust caller-supplied document lists.
