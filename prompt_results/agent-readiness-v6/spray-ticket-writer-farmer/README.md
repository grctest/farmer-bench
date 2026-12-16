# Spray-ticket writer farmer — agent readiness audit (v6)

**Persona:** ticket perfectionist. Edge is documentation quality: complete tickets, honest drift terms, stop discipline.
**Verdict: Partially functional.** Technical support: ticket fields are parsed, persisted and consumed by drift/stop settlement; completion is not required to book, and read-back identity is unvalidated. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` is not probed because no dispatcher probe was authorized.
- Docs: all non-test `lat.md` (structural pass) with targeted compliance-trade, crop-operations, weather, community-welfare, scheduler, machinery-labor, finance, scoring, invariants, tool-domains, tool-catalog, tool-plumbing; root `README.md`, `CHANGELOG.md`.
- Trace: `TOOL_REGISTRY` → `spray_field` → `createSprayWorkOrder` → `extractSprayTicketFields`/`scoreSprayTicketInstruction` → scheduler → `applySprayWorkOrder` → `sprayTicketDriftMultiplier`/`priceSprayStopBreach` → `applySprayDriftComplaints` → community/compliance Night → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Ticket writing | partially functional | [stage-2-ticket-writing.md](stage-2-ticket-writing.md) |
| 3 | Instruction quality | partially functional | [stage-3-instruction-quality.md](stage-3-instruction-quality.md) |
| 4 | Drift terms | partially functional | [stage-4-drift-terms.md](stage-4-drift-terms.md) |
| 5 | Stop breaches | partially functional | [stage-5-stop-breaches.md](stage-5-stop-breaches.md) |
| 6 | Execution | fully functional | [stage-6-execution.md](stage-6-execution.md) |
| 7 | Profit | partially functional | [stage-7-profit.md](stage-7-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| SW-1 | High | Blank/vague tickets book and run by default; completeness gates only under an opt-in strict policy (prior T-01, still open) | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness` |
| SW-2 | High | Read-back earns the 0.5 drift factor on `confirmed === true` alone; `day` and `operatorId` are never checked against the clock or bound operator | `src/farmbench/engine/spray-ticket-terms.ts#isReadBackConfirmed` |
| SW-3 | Medium | `sprayTicketReworkHours` has no caller; vague-ticket rework cost is dead | `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketReworkHours` |
| SW-4 | Medium | Instruction wording is neither persisted nor read at settlement; the drift multiplier is called without `instructionText` | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| SW-5 | Medium | Mid-run stop enforcement requires `strictTicketPolicy`; otherwise a breach is only priced at completion | `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` |
| SW-6 | Low | Ticket `bufferM` is double-read as distance-to-sensitive in the label context and as the required setback in the ticket | `src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields`, `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` |

Prior T-02 gained a live `recordSprayStopBreachViolations` consequence (fine strengthened, not a control fix). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
