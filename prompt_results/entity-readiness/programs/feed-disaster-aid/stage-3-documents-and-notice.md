# Stage 3 - Documents and notice

**Verdict: Partially functional.**

The document ids are enforced against the state-backed filing, but the 30-day notice
window is only checked against a caller-supplied `reportedDay`, and the two tools
disagree on which documents are required; the notice deadline is also not disclosed
before a filing exists.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | notice constant | `disaster-aid.ts:42-43` | source-verified |
| Executed | notice window check | `disaster-aid.ts:374-384` via `claimNoticeMet` (`non-crop-insurance.ts:103-117`) | source-verified |
| Executed | `reportedDay` is caller-chosen, not the clock | `tools/registry/disaster-aid.ts:112`, `:157-171` | source-verified (NEW-01) |
| Executed | known-document and required-document check | `disaster-aid.ts:385-400` | source-verified |
| Executed | filing requires *all* canonical aid documents | `logistics.ts:2168-2177`; `REQUIRED_AID_DOCUMENTS` `disaster-aid.ts:55-58` | source-verified |
| Executed | claim requires only kind-specific + loss evidence | `disaster-aid.ts:145-149`, `:217-221` | source-verified |
| Executed | filing must agree with claim documents | `disaster-aid.ts:404-419` | source-verified |
| Observable | late notice -> `DEADLINE_PASSED` | `disaster-aid.ts:209-220` | source-verified |
| Observable | notice countdown only after a filing | `disaster-aid.ts:296-299`, rows gated `:272-278` | source-verified |

## Trace

- **Public tools**: `file_disaster_aid_documents` (`logistics.ts:2112`),
  `claim_disaster_aid` (`disaster-aid.ts:86`), `get_disaster_aid_status`
  (`quotes.ts:896`).
- **Handler**: filing reads `eventId`, `lossDay`, `acres`, `documents`
  (`logistics.ts:2119-2135`); claim reads filing documents as the authoritative set
  (`disaster-aid.ts:142-144`).
- **Engine mutation**: `recordAidFiling` (`disaster-aid.ts:88-108`).
- **Scheduler/Night**: `grantReceiptsNight`.
- **Persisted state**: `extendedSystems.aidFilings` bounded to 24 entries.
- **Observation**: status `daysToNoticeDeadline` (`disaster-aid.ts:296-299`).
- **Ledger/NAV**: none until claim.

## Notes

`REQUIRED_AID_DOCUMENTS` is the union of all three ids (`disaster-aid.ts:55-58`), so a
feed filing must include `pasture_records` even though a feed claim only needs
`feed_inventory` + `loss_evidence`. This is friction and an inconsistency, not a
soundness hole.

The notice gate is not state-bound: `AidFiling` records no filing day
(`disaster-aid.ts:61-67`) and `reportedDay` comes from the request
(`tools/registry/disaster-aid.ts:112`), so a late claim can assert an in-window report
day. See NEW-01 in [findings-and-fixes.md](findings-and-fixes.md).
