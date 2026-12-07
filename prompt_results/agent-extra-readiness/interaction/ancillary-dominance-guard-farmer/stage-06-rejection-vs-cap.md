# Stage 6 — Rejection vs cap

Distinguish a genuine rejection from a cap; confirm a cap is not misclassified as a rejection that increments a strike counter.

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `record_ancillary_income` result codes |
| Registration/availability | n/a |
| Handler | `finance.ts:2649-2669`, `2797-2817` |
| Engine mutation | none when capped |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | none |
| Observation/alert | `data.dominanceTripped`, `data.dominanceBlocked`, `data.cappedCents` |
| Ledger/NAV | unchanged when fully capped with no cost |
| Source symbol | `src/farmbench/tools/tool-codes.ts` (`toolStatusForCode`) |
| Evidence class | source-verified |

## Trace

Both the fully-capped early return and the partially-capped settlement return `code: 'OK'` (`finance.ts:2652`, `2799`). `OK` maps to the `ok` status, so the dispatcher's failure branch (`dispatcher.ts:1590-1600`) takes the `else` and *deletes* any failure count for the call key. A cap is therefore never counted as a rejection.

Genuine rejections on this tool use distinct codes: `NO_OFFER`, `LICENCE_REQUIRED`, `NO_WORK_EVIDENCE`, `UNKNOWN_NEIGHBOUR`, `CAPACITY_EXCEEDED`, `ALREADY_SETTLED`, `VALIDATION_ERROR` (`finance.ts:2415-2550`). `CAPACITY_EXCEEDED` is the owner-hours rejection, not the cap.

The one weakness is observability, not classification: the capped `OK` result does not say "you were capped to zero because the ceiling was reached" in a notice (see stage 3).
