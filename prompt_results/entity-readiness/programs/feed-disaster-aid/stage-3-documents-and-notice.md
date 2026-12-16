# Stage 3: Documents and notice

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `file_disaster_aid_documents` accepts `documents`/`filedDocuments`; claim reads the filing | `logistics.ts:2160-2180` |
| Reachable | Unknown documents rejected; all `REQUIRED_AID_DOCUMENTS` required at filing | `logistics.ts:2188-2196`, `:2226-2234` |
| Executed | 30-day notice measured from persisted loss day to persisted filed day | `disaster-aid.ts:393-402`; `claimNoticeMet` |
| Effective | Late notice returns `LATE_NOTICE` → `DEADLINE_PASSED` | `disaster-aid.ts:223-225` |
| Observable | `disasterAidStatus` publishes `daysToNoticeDeadline` | `disaster-aid.ts:302-305` |
| Settled | No payment on refusal | same |
| Repeatable | **Re-filing replaces the filing and resets `filedDay`** | `disaster-aid.ts:101-110` |

## Trace and notes

- **F-01 (High):** `recordAidFiling` filters out the existing event/year filing and appends a new one with `filedDay: state.clock.day` (`disaster-aid.ts:97-110`). A late farmer can re-file documents later and the notice check then measures from the new day, laundering the 30-day window. The dedupe key does not prevent this because the claim is made after the replacement.
- **F-04 (Medium):** `file_disaster_aid_documents` requires every document in `REQUIRED_AID_DOCUMENTS` (`feed_inventory`, `pasture_records`, `loss_evidence`) regardless of kind (`logistics.ts:2226-2234`), while the claim only needs the kind-specific set plus `loss_evidence` (`disaster-aid.ts:156-160`). A feed claim is forced to file pasture records it does not use.
- `disasterAidStatus` returns only events that are active *today* and already have a complete filing (`disaster-aid.ts:271-284`), so an agent cannot discover an active event before filing, nor a loss day that has passed while the event is still active.

Findings: F-01, F-04.
