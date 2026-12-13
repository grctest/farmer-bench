# Stage 3 - Aid documents

Recovery path: `file_disaster_aid_documents` -> `claim_disaster_aid` ->
`evaluateDisasterAid`.

Design intent: [[lat.md/information-programs.md#Insolvency and support]] -
disaster aid requires its own notice, documents and acre cap; a caller
assertion cannot substitute.

## Source verification

- The filing tool
  ([[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]],
  `file_disaster_aid_documents`, logistics.ts:2150-2237) validates an event id,
  a loss day inside 1..365 and not after the clock, positive acres within
  `farmAcreageForAid`, an active event covering the loss day, and documents
  from the closed `DISASTER_AID_DOCUMENT_IDS` set; it persists one
  `AidFiling` (event, year, loss day, filed day, acres, documents) through
  `recordAidFiling` (disaster-aid.ts:90-114).
- `evaluateDisasterAid`
  ([[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]],
  disaster-aid.ts:363-531) requires the filing, the event active on the filed
  loss day (`UNLINKED_EVENT`), a 30-day notice from persisted loss to persisted
  filing (`LATE_NOTICE`, `DISASTER_AID_NOTICE_DAYS` = 30), exact document
  agreement with the filing (`MISSING_DOCUMENT`/`UNVERIFIED_DOCUMENT`), filed
  loss day and acres equal to the filing with acres within farm acreage
  (`INVALID_LOSS`/`INVALID_ACRES`), and a positive remaining recovery cap.
- `claim_disaster_aid` also requires a current-year acreage report and an
  active insurance policy (`disasterProgramPrerequisites`,
  registry/disaster-aid.ts:44-69), returns `NO_FILING`/`NO_LOSS_RECORD`
  without a filing, and refuses a duplicate `disaster_aid:<kind>:<event>:<field>:<year>`
  key (`ALREADY_FILED`, :250-263).

## State effect (source-derived)

Without a filing the claim returns `NO_LOSS_RECORD` and posts nothing. A
filing with documents that differ from the claim returns `UNVERIFIED_DOCUMENT`.
The caller cannot raise acres above the filing, the field or the farm.

## Caveat

The filing itself is caller-authored (loss day, acres, semantic document ids);
the engine verifies the claim against it rather than against external evidence.
That is the documented seam, but it means "documents" are attestations, not
inspected artifacts.

## Verdict

Effective. Runtime not re-probed.
