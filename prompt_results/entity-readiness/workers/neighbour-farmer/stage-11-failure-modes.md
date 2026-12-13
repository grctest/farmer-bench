# Stage 11 - Failure modes

Stage verdict: **Partially functional**.

Standing collapse, hostile terms, drift complaints and lost slots are real and recoverable without a cash mint. The unreturned-machine case is weak because the machine never left.

## Trace

| Failure | Outcome (source-verified) |
|---|---|
| Drift complaint | Standing drops by the kind/magnitude delta, complaints +1, reputation mirrored (community.ts:650-678; crop-interventions.ts:360-430). Recovery: `respond_to_complaint`, donate, fair trade.
| Standing collapse | Clamped at 0, band `hostile`, buy surcharge 1.05x (community.ts:132-153). No reset path; repair is incremental.
| Hostile trade refusal | Not implemented - only a 5% surcharge (NF-04).
| Unreturned borrowed machine | `share_equipment borrow` adds no machine, so there is no unreturned-capacity loss; the loan stays `on_loan` until `return_equipment` (NF-02).
| Lost elevator slot | `SLOT_FULL` with `nextAvailableDay`; the order stays unbooked and no freight is charged (registry/logistics.ts:1340-1400).
| Duplicate inventory | Not found: trade consumes/creates one lot with unique ids.

## Findings

- **NF-02 (Medium)** and **NF-04 (Low)** as above.
