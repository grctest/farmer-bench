# Agent readiness v6 — spray-ticket writer farmer (prompt 85)

## Overall verdict

Partially functional.

### Technical support

The public `spray_field` surface accepts the full ticket schema (setup fields plus `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` with aliases), books or queues work orders, and prices stop breaches at completion via `priceSprayStopBreach`. Ticket completeness and instruction grade reach settlement through `sprayTicketDriftMultiplier`. However, three ticket helpers (`applySprayTicketDriftTerm`, `sprayTicketReworkHours`, `sprayTicketsForAudit`) remain without live callers, ticket buffer does not change drift geometry, applicator skill does not change spray efficacy, and no consolidated ticket read exists. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference is profitable on seeds 2–3 and negative on seed 1; no ticket-completeness lever is published. Source-only cannot prove a ticket-driven profit.

## Scope

Prompt 85 stages 1–7: orientation, ticket writing, instruction quality, drift terms, stop breaches, execution, profit. Scope is the ticket instruction loop; label legality, sprayer cleaning and marketing are out of scope.

## Method and evidence labels

Read the full prompt, current non-test `lat.md/`, root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v3/v4 reports were used only as leads after source tracing. Labels: **source-verified**, **committed-artifact**, **historical**; nothing is **runtime-probed**. A1–A16 remediation was treated as pending unless visible in source; several v4 items are visibly closed.

## Severity counts

| Severity | Open | Closed in source |
|---|---|---|
| High | 3 | 5 |
| Medium | 2 | 1 |
| Info | 0 | 1 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Ticket inputs not in observation |
| 2 Ticket writing | [stage-2-ticket-writing.md](stage-2-ticket-writing.md) | Partially functional | Schema complete; blank-ticket behavior unpriced |
| 3 Instruction quality | [stage-3-instruction-quality.md](stage-3-instruction-quality.md) | Partially functional | Three ticket helpers dead |
| 4 Drift terms | [stage-4-drift-terms.md](stage-4-drift-terms.md) | Partially functional | Ticket buffer not used in geometry |
| 5 Stop breaches | [stage-5-stop-breaches.md](stage-5-stop-breaches.md) | Partially functional | Breach priced, stop discovery late |
| 6 Execution | [stage-6-execution.md](stage-6-execution.md) | Partially functional | Applicator skill absent from efficacy |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No ticket lever; seed 1 negative |

## Top open issues

- S-01 (High): `applySprayTicketDriftTerm`, `sprayTicketReworkHours`, `sprayTicketsForAudit` have no live callers.
- S-02 (High): `workerSkillFactor` never feeds `sprayCoverageEfficacy`.
- S-03 (Medium): `baseBufferM` uses the label buffer, not the ticket's `bufferM`.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
