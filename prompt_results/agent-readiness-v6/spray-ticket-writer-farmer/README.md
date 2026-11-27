# Agent readiness v6 — the spray-ticket writer farmer (prompt 85)

## Overall verdict

Partially functional.

### Technical support

Ticket fields are parsed and priced: `extractSprayTicketFields` feeds `createSprayWorkOrder`, `sprayTicketDriftMultiplier` is consumed in `crop-operations.ts`, and `priceSprayStopBreach` is a live settlement call. The schema admits the aliases and `strict`. Blank tickets book and run untouched; instruction wording is graded but only completeness/drift fields reach settlement; stop-breach detection is largely post-hoc at completion. No runtime probe was run.

### Economic viability

Not established. No complete-vs-vague ticket A/B exists; the committed reference is unprofitable on seeds 1–3. Source-only analysis cannot prove this persona profitable.

## Scope

Prompt 85 stages 1–7; spray tickets, instruction quality, drift terms, stop breaches and execution. Label legality, sprayer cleaning and strategy are out of scope except where a ticket decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 0 | 0 | 1 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | T-02: stop status is observable but does not drive an execution-time stop. |
| 2 ticket writing | [stage-2-ticket-writing.md](stage-2-ticket-writing.md) | Partially functional | T-01: blank tickets book; T-04: stated buffer is advisory. |
| 3 instruction quality | [stage-3-instruction-quality.md](stage-3-instruction-quality.md) | Partially functional | T-03: wording quality is advisory by design; do not claim a cash effect. |
| 4 drift terms | [stage-4-drift-terms.md](stage-4-drift-terms.md) | Partially functional | T-04: ticket buffer and gate buffer can diverge. |
| 5 stop breaches | [stage-5-stop-breaches.md](stage-5-stop-breaches.md) | Partially functional | T-02: breach is discovered post-execution. |
| 6 execution | [stage-6-execution.md](stage-6-execution.md) | Partially functional | See stage doc |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No finding ID: persona profitability unproven. |

## Top open issues

- T-01 (High): Blank and vague tickets receive the same booking path as complete tickets
- T-02 (High): Stop-breach consequences are discovered at completion rather than before execution
- T-03 (Medium): Instruction wording is graded but is not the settlement authority
- T-04 (Medium): Buffer/setup values are caller-supplied and only partially bounded at creation

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

