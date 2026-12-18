# Stage 3: Documents and notice

Verdict: **Partial** · Evidence class: **source-verified**

Question: are the required document ids and the 30-day notice window enforced before a filing is accepted / a claim paid?

## Evidence matrix

| Gate | Status | Evidence | Symbol | Evidence class |
|---|---|---|---|---|
| Exposed | Pass | Filing accepts `documents`/`filedDocuments`; claim reads the persisted filing; status publishes `requiredDocuments` and `daysToNoticeDeadline` | `logistics.ts:2185-2193`; `disaster-aid.ts:144-146`, `:319-322`; `quotes.ts:938` | source-verified |
| Reachable | Pass | Unknown document ids rejected at filing; all `REQUIRED_AID_DOCUMENTS` required | `logistics.ts:2202-2205`, `:2227-2236` | source-verified |
| Executed | Pass | `claimNoticeMet(lossDay, filedDay, 30)` on persisted days; claim re-verifies document set equality | `disaster-aid.ts#evaluateDisasterAid` (`:410-419`, `:420-453`); `non-crop-insurance.ts#claimNoticeMet` (`:101-114`) | source-verified |
| Effective | Partial | Notice clock is measured from `filing.filedDay`, not caller `reportedDay`; but the filing demands all three documents for both kinds while the claim/status use a kind-specific pair | `disaster-aid.ts:393-394`, `:240-245`; `disaster-aid.ts#disasterAidToolEntries` `:154-158`; `logistics.ts:2227-2234` | source-verified |
| Observable | Partial | `DEADLINE_PASSED` on late notice, `MISSING_DOCUMENT`/`UNVERIFIED_DOCUMENT` otherwise; observation discloses notice deadline and missing docs, but `get_disaster_aid_status` hides unfiled events | `disaster-aid.ts:218-233`; `disaster-recovery-view.ts:155-159`, `:225-229`; `disaster-aid.ts:288-301` | source-verified |
| Settled | Pass | No payment on late/missing-document refusal | `disaster-aid.ts:410-453` early returns | source-verified |
| Repeatable | Pass | Re-file preserves the earliest filed day and refuses any change that shortens the notice interval | `disaster-aid.ts#recordAidFiling` (`:91-130`) | source-verified |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `file_disaster_aid_documents` | logistics `invoke` | `aidFilings` with `filedDay: state.clock.day` | n/a | `disaster.events[].missingDocuments`, `daysToNoticeDeadline` | none | `src/farmbench/tools/registry/logistics.ts:2176-2255` | source-verified |
| `claim_disaster_aid` | disaster-aid `invoke` | none on refusal | n/a | `DEADLINE_PASSED` / `MISSING_DOCUMENT` / `UNVERIFIED_DOCUMENT` | none on refusal | `src/farmbench/tools/registry/disaster-aid.ts:110-247` | source-verified |
| `get_disaster_aid_status` | quotes `invoke` | none | n/a | `requiredDocuments`, `daysToNoticeDeadline`, `enablingTool` | none | `src/farmbench/tools/registry/quotes.ts:912-945` | source-verified |

## Trace and notes

- Document ids are the closed set `DISASTER_AID_DOCUMENT_IDS = ['feed_inventory','pasture_records','loss_evidence']` (`disaster-aid.ts:47-51`); `REQUIRED_AID_DOCUMENTS` is all three (`:57-59`). Filing rejects an unknown id (`:2202-2205`) and requires all three (`:2227-2236`). `close_program_documents` independently resolves `feed_disaster` to `['feed_inventory','loss_evidence']` from `DISASTER_PROGRAMS` (`programs.ts:96-108`, `:1852-1866`).
- **30-day notice:** `claimNoticeMet` is `reportedDay >= lossDay && reportedDay - lossDay <= noticeDays` (`non-crop-insurance.ts:101-114`). `evaluateDisasterAid` supplies `lossDay = filing.lossDay` and `filedDay = filing.filedDay` (`:393-394`), while the tool sets `reportedDay = state.clock.day` and echoes a caller `reportedDay` as ignored (`disaster-aid.ts:112`, `:148`). A late claim returns `LATE_NOTICE` → `DEADLINE_PASSED` (`:410-419`, `:221-222`).
- **Prior High notice-laundering finding is resolved:** `recordAidFiling` now keeps the earliest `filedDay` for an event/year and refuses a replacement that would shorten the notice interval (`disaster-aid.ts:101-118`). Because the filing tool always writes `filedDay: state.clock.day` (`logistics.ts:2242`), a caller cannot move the clock forward. Source-derived attempt check: re-file at a later clock day with a later `lossDay` yields `earliest - newLoss` smaller than the prior interval, so the guard returns the unchanged state.
- **F-02 (Medium, open):** the filing requires all three documents for either kind (`logistics.ts:2227-2234`), but the claim requires only `feed_inventory`+`loss_evidence` (feed) or `pasture_records`+`loss_evidence` (grazing) (`disaster-aid.ts:154-158`; `aidRequiredDocuments` `:240-245`). A feed claim is forced to file `pasture_records` it never uses. Fail-closed, but an unnecessary and undocumented burden.
- **F-05 (Low, open):** `disasterAidStatus` only emits an event row when the event is active *today* and a filing with the kind-specific documents already exists (`disaster-aid.ts:288-301`), yet `get_disaster_aid_status` is described as "Pre-filing disaster-aid status: active eligible events…" (`quotes.ts:921`). The agent cannot discover *which* active event to file for from that tool. This is partially mitigated: `disasterRecoveryView` lists all active forage/campaign events with `filed`, `missingDocuments`, `daysToNoticeDeadline` and `enablingTool` (`disaster-recovery-view.ts:136-232`), and it is published in the main observation via `projectExternalities` (`observe-views.ts:2130`, `:2152`, `:4499`).
- **Resolved:** status cap mismatch (it now uses `disasterRecoveryCapCents(filing.acres)`, the same acreage the claim is forced to match — `disaster-aid.ts:318` vs `:503`).
