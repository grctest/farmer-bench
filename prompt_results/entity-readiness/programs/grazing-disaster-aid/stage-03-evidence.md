# Stage 3 — Evidence (`grazing_disaster`)

**Bottom line: PARTIAL (GD-02, GD-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `file_disaster_aid_documents` (`logistics.ts:2012-2075`) requires `pasture_records` and `loss_evidence` for grazing (via `REQUIRED_AID_DOCUMENTS`, `engine/disaster-aid.ts:41-53`). |
| Reachable | PASS | Filing tool validates `eventId`, `lossDay` and document ids (`logistics.ts:2038-2061`). |
| Executed | PARTIAL | `recordAidFiling` persists the filing; `evaluateDisasterAid` compares the claim to it (`engine/disaster-aid.ts:213-243`). The filing itself does not validate the event or state pasture acreage (GD-02). |
| Effective | PASS for notice | `claimNoticeMet(...,30)` is live (`engine/disaster-aid.ts:38,184-194`). |
| Observable | PARTIAL | Status tool shows `documents`, `filed`, `maxAcres` and `daysToNoticeDeadline` (`quotes.ts:867-880`) but uses the wrong event set and static pool (GD-03). |
| Settled | N/A | — |
| Repeatable | PASS by source | Filing replacement is keyed by `(eventId, yearIndex)` (`engine/disaster-aid.ts:89-98`). |

Runtime **not re-probed**; no claim that an agent actually filed or proved pasture loss in a run.
