# Stage 3 — Documents and notice (`feed_disaster`)

**Bottom line: PARTIAL (FD-01, FD-02, FD-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `file_disaster_aid_documents` (`logistics.ts:2012-2075`) and `get_disaster_aid_status` (`quotes.ts:842-893`) expose the document/notice workflow. |
| Reachable | PASS | Filing tool requires `eventId`, `lossDay`, positive `acres`, and all `DISASTER_AID_DOCUMENT_IDS` (`:2038-2061`). |
| Executed | PARTIAL | `recordAidFiling` persists the filing (`engine/disaster-aid.ts:83-103`); `evaluateDisasterAid` compares the claim to it and rejects mismatches (`:213-243`). But the filing itself does not verify the event or state acreage (FD-02), and `apply_grant` ignores filings entirely (FD-01). |
| Effective | PASS for notice | `claimNoticeMet(lossDay, reportedDay, DISASTER_AID_NOTICE_DAYS=30)` (`engine/disaster-aid.ts:38,184-194`) is live; late notice maps to `DEADLINE_PASSED` at the tool (`disaster-aid.ts:168-170`). |
| Observable | PARTIAL | Status tool discloses `daysToNoticeDeadline` (`quotes.ts:875-879`) but uses the wrong event set and static pool (FD-03). |
| Settled | N/A | — |
| Repeatable | PASS by source | `recordAidFiling` replaces an existing filing for the same `(eventId, yearIndex)` (`:89-98`). |

Runtime **not re-probed**; no claim that an agent actually met the 30-day window in a run.
