# Stage 9 - Settlement and ledger/NAV

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fee posts once | one `professional_fees` debit / cash credit at booking | source-verified: `src/farmbench/engine/consultation.ts:452-475` |
| No second charge at reply | `advanceConsultationNight` posts nothing | source-verified: `consultation.ts:527-722` |
| Treatment costs post separately and once | `spray_field`/plan/scout work orders settle their own costs through the scheduler | source-verified: `src/farmbench/engine/scheduler/index.ts`; `lat.md/crop-operations.md` |
| NAV counts them | cash falls; `computeNav` sums cash/inventory/growing crops; `scoreFarmRun` = terminal - opening | source-verified: `src/farmbench/engine/scoring.ts:800-890,1320-1377` |
| Record/reply/expense durable | consultation records are persisted state validated by invariants | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520`; `lat.md/persistence.md` |
| Cancel ledger | forfeiture debits `losses`, credits `professional_fees`; no cash movement | source-verified: `consultation.ts:1424-1458` |

## Notes

- The consult fee is an expense that reduces NAV; the advice itself has no book value. Whether it pays back is stage 13.
