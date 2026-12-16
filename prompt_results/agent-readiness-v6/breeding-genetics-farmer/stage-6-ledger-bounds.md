# Stage 6 - Ledger bounds (genetics record cap, paging, ids)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_genetics {cursor, limit}` with cursor paging. |
| Reachable | pass | Livestock-gated read. |
| Executed | pass | `src/farmbench/engine/livestock-cohorts.ts#appendGeneticsRecord` appends and prunes. |
| Effective | pass | `GENETICS_LEDGER_CAP = 400`; pruning prefers dead/sold/culled rows, then oldest. `nextGeneticsRecordSequence` derives the next id from persisted ids, so pruning cannot recycle an id. |
| Observable / recoverable | pass | Stable animal/parent ids survive pruning; paging returns a next cursor. |
| Settled / durable | pass | Records persist across ticks; offspring are appended at birth. |
| Repeatable / economical | pass | Continued recording works on large herds because the cap is enforced per append. |

## Trace

- Tool: `get_genetics`.
- Registration: `getGeneticsStatus`.
- Engine: `appendGeneticsRecord`, `ensureIndividuals`, `expressEpd`, `nextGeneticsRecordSequence`.
- Night caller: calving writes.
- Persisted state/invariants: genetics records (cap 400) validated by the hub.
- Observation/alert: paged read.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found. The donor-stamp defect (stage 4) corrupts record *content* but not the bound.
