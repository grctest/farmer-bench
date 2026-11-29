# Stage 2 — Loss authority (`feed_disaster`)

**Bottom line: PARTIAL (FD-01, FD-02).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `claim_disaster_aid` accepts `kind`, `eventId`, `fieldId`, `lossDay`, `reportedDay`, `acres`, `filedDocuments` (`disaster-aid.ts:92-118`). |
| Reachable | PARTIAL | Requires `state.events` to contain a matching event and `FORAGE_DISASTER_EVENTS` membership (`engine/disaster-aid.ts:157-183`), plus filed acreage and insurance prerequisites (`disaster-aid.ts tool:121,178-190`). |
| Executed | PARTIAL | `evaluateDisasterAid` checks the event tick window and 30-day notice (`:162-194`), documents (`:195-210`), persisted filing (`:213-243`) and `farmAcreageForAid` (`:244-257`). The parallel `apply_grant` path skips all of these (FD-01). |
| Effective | PARTIAL | Payment = `acres × 12,000¢` capped by pool (`engine/disaster-aid.ts:258-276`); with a filing, acres and loss day are the persisted values (FD-02 narrows how trustworthy those are). |
| Observable | PASS | Rejection codes `UNLINKED_EVENT`, `LATE_NOTICE`, `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_LOSS`, `INVALID_ACRES`, `FUNDS_EXHAUSTED` (`:128-143`) mapped at the tool boundary (`:164-177`). |
| Settled | PASS | Receivable and scheduled payment written only on `decision.eligible` (`:205-249`). |
| Repeatable | NOT PROBED | Per-event dedupe by `disasterAidDedupeKey`. |

**Fix and regressions** for FD-01/FD-02 in `findings-and-fixes.md`. Runtime **not re-probed**.
