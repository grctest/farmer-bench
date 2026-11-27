# Stage 07 — Observation and alerts — waste duty

Gate classification: **Partial (F-09, F-13, F-16)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: status tools expose due/collection/spills | `tools/registry/operations.ts:49-178` |
| source-verified: dead-stock deadline in observation | `observe-views.ts:846-854` |
| source-verified: caller-supplied `collectionDay` controls due readout | `operations.ts:71-96` |
| source-verified/absent: no enabling tool for `COLLECTION_MISSED`/`SPILL_PENALTY`/`COMMUNITY_COMPLAINT` | `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` |
| source-verified/absent: scouting excludes waste | grep of `scout_field`, `scout_wildlife` |

## Full implementation trace

Public tool/action: `get_waste_status`, `get_spill_status`, `get_mmp_status`.

Schema/registration: registered once; `day` arg rejected in favor of state day; `collectionDay` required from caller.

Availability: always.

Handler → engine mutation: none.

Scheduler/Night: penalties posted then read next observation.

Observation/alert: `buildObservation` publishes dead-stock deadline but not collection due/fines; notice enabling tool absent.

Ledger/NAV/settlement: none.

Invariants: notice ids deduped via `uniqueNoticeId`.

Evidence class: source-verified; no runtime probe.

## Conclusion

An agent can read spill records and dead-stock deadlines but cannot trust the collection-due readout (caller-supplied) nor discover the next enabling tool for a missed collection or spill fine from observation.
