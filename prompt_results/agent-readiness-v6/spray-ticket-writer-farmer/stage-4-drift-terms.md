# Stage 4 — Drift terms

**Verdict: partially functional.** Complete tickets do cut persisted drift exposure, but a fabricated read-back earns the best multiplier.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_spray_stop_status`; ticket fields on `spray_field` | source-verified |
| Reachable | pass | ticket fields optional | source-verified |
| Executed | pass | `applySprayTicketDriftTerm` (186) → `sprayTicketDriftMultiplier` (167) → `applySprayDriftComplaints` (`crop-interventions.ts`) | source-verified |
| Effective | partial | complete+read-back → 0.5; complete or specific → 0.75; vague → 1.5; read-back identity unvalidated (SW-2) | source-verified |
| Observable | pass | `sprayTicketAuditLift` reports complete/read-back/blank counts in the inspection packet | source-verified |
| Settled/durable | pass | drift complaints route through `recordNeighbourComplaint` and community Night | source-verified |

## Trace

- Engine: `sprayTicketDriftMultiplier` (`spray-ticket-terms.ts:167`), `applySprayTicketDriftTerm` (186), `applySprayDriftComplaints` (`crop-interventions.ts`), `driftSetbackDistanceM`/`driftDepositionFactor` (`weather.ts`).
- Settlement: `applySprayWorkOrder` (`crop-operations.ts:1204-1240`) applies the multiplier to complaint odds; stop breach routes separately.
- Night: `applyCommunityComplaintEvents` (`community.ts`), `communityComplaintsNight` (`finance/lifecycle-night.ts`).
- Persisted state: community standing, complaints, violation records.
- Observation: standing and complaint notices.
- Ledger/NAV: fines and standing adjustments reach cash/NAV.
- Symbols: `SPRAY_TICKET_COMPLETE_DRIFT_FACTOR` = 0.5, `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR` = 0.75.

## Notes

- SW-2: `isReadBackConfirmed` (104) returns `readBack?.confirmed === true`; `readBack: true` alone qualifies. `day` and `operatorId` are shape-checked by `parseSprayReadBack` but never compared to `state.clock.day` or the operator bound to the order. A ticket can claim a confirmed read-back by a non-existent operator on a future day and still halve complaint odds.
- The ticket `bufferM` is part of completeness and of the label legal context (SW-6/LA-6), but it does not feed `driftSetbackDistanceM`; drift geometry comes from weather and field/neighbour data.
