# Stage 5 — Stop breaches

**Verdict: partially functional.** A breach is priced at completion exactly once, but mid-run stop only happens under an opt-in strict policy.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `stopRule` on the ticket; `get_spray_stop_status` preview | source-verified |
| Reachable | pass | stop rule optional; strict policy flag optional | source-verified |
| Executed | pass | `strictStopRuleBreach` pauses the order when `strictTicketPolicy === true` (`scheduler/index.ts:625-640`); completion always prices a breach | source-verified |
| Effective | partial | default standard runs work through the breach and pay at completion; only strict pauses | source-verified |
| Observable | pass | `SPRAY_STOP_BREACH` notice, breach reasons, violation record | source-verified |
| Settled/durable | pass | `priceSprayStopBreach` posts rebook debit and routes complaints; `recordSprayStopBreachViolations` adds the compliance consequence | source-verified |

## Trace

- Engine: `sprayStopBreach` (`spray-ticket-terms.ts:260`), `priceSprayStopBreach` (285), `weatherForSprayStop` (245).
- Scheduler: `strictStopRuleBreach` + `pauseOnStopRuleBreach` (`scheduler/index.ts:625-645`).
- Completion: `applySprayWorkOrder` (`crop-operations.ts:1211-1250`) prices with `SPRAY_STOP_HOURLY_COST_CENTS` (1500) × `SPRAY_STOP_COST_HOURS` (2).
- Night/compliance: `recordSprayStopBreachViolations` (`compliance.ts:878`) called by the Night compliance pass (322).
- Persisted state: violation records, notices, community complaints.
- Observation: notice id `NOTICE-SPRAY-STOP-BREACH-<orderId>`, posted once.
- Ledger/NAV: rebook debit; fines.
- Symbols: `SPRAY_STOP_COST_HOURS` = 2.

## Notes

- SW-5: an agent that writes a stop rule but not `strictTicketPolicy` cannot stop mid-pass; it only learns at completion. Both the pause and the pricing are real, but the default does not honour the ticket cutoff.
- Breach pricing is idempotent by notice id and by the order completing once.
