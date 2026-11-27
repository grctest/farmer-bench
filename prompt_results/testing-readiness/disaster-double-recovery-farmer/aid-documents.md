# Aid documents

**Verdict: guarded.** Disaster aid checks its own event, notice, documents and acre cap rather than reusing another program's filing.

## Intent

`lat.md/information-programs.md#Programs` lists 30-day notice, known-document and acre-cap validation for feed/grazing disaster aid.

## Reality (source-verified)

- `src/farmbench/engine/disaster-aid.ts:7-51` — closed `DISASTER_AID_KINDS`, `FORAGE_DISASTER_EVENTS`, rate/pool tables, `DISASTER_AID_NOTICE_DAYS = 30`, `DISASTER_AID_DOCUMENT_IDS`, `REQUIRED_AID_DOCUMENTS`, `DISASTER_AID_LAG_DAYS = 45`.
- `:147-210` — `evaluateDisasterAid` rejects an event not active on the claimed loss day or outside `FORAGE_DISASTER_EVENTS` (`UNLINKED_EVENT`), a notice outside 30 days (`LATE_NOTICE`), and any unknown or missing document id (`MISSING_DOCUMENT`).
- `:211-277` — it then cross-checks a persisted `aidFilingFor(...)` record so caller-supplied documents/loss day/acres are hints, not authority, and rejects `UNVERIFIED_DOCUMENT`/`INVALID_ACRES`/`INVALID_LOSS`/`FUNDS_EXHAUSTED`.
- `src/farmbench/tools/registry/disaster-aid.ts:86-160` — `claim_disaster_aid` additionally requires a filed acreage report and active crop insurance (`DISASTER_PREREQUISITE_MISSING`), and enforces one claim per event/field.

## Observed

Source-verified only; no aid claim was executed.

## Classification

**Guarded.** The one-claim-per-event/field scope limits repeat aid, though it does not coordinate with insurance indemnities (see `recovery-ceiling.md`).
