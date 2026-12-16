# Stage 5 - Transport

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock {action:'sell'|'auction'|'processor_delivery'}`, `cull_livestock`, `send_to_processing` each registered once. |
| Reachable | pass | Requires head and a gate-passing herd. |
| Executed | pass | Transport condition/hours are read by `src/farmbench/engine/livestock-welfare.ts#transportWelfare`; some outlets deliberately ignore caller transport values (they derive from state). |
| Effective | pass | Welfare violations, mortality/shrink and price effects are applied on the path; `src/farmbench/engine/livestock-processing.ts#processorTransportSettlement` prices delivery.
| Observable / recoverable | pass | Refusal names the gate; conditions above the band reduce price rather than silently pass.
| Settled / durable | pass | Head removal and cash/receivable post once.
| Repeatable / economical | pass | Multiple shipments per season.

## Trace

- Tools as above.
- Engine: `transportWelfare`, `processorDeliveryAcceptance`, `processorTransportSettlement`, `auctionSale`.
- Night caller: processing/auction settlement.
- Persisted state: herd head, receivables.
- Observation/alert: transport readiness.
- Ledger/NAV: sale proceeds, shrink.
- Exact symbols as above.

## Notes

No defect found; caller transport labels are not trusted.
