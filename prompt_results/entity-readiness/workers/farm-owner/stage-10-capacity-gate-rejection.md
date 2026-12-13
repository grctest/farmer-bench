# Stage 10 — Capacity and gate rejection

The owner's hour and fatigue gates reject before work is booked, unavailable hired hands cannot take assignments, and queued work keeps a reassignment path. Rejections are specific and non-destructive.

## Evidence matrix

| Gate | Exact source symbol | Code / data | Evidence |
|---|---|---|---|
| Owner fatigue/score | `registry-work-order-activation.ts:297-320` | `OPERATOR_EXHAUSTED` (fatigue, wellbeing, no state change) | source-verified |
| Owner 12 h | same | `OWNER_HOURS_EXCEEDED` with `projectedHours`, `maxHoursPerDay`, `overtimeMultiplier`, `enablingTool: end_day` | source-verified |
| Night overtime band | `scheduler/index.ts:1904-1928` | owner not bound past 18 h | source-verified |
| No operator | `ownerHoursError`/`NO_OPERATOR` (`tools/registry/info-economy.ts:116-131`; `registry-work-order-activation.ts:272-280`) | `NO_OPERATOR` + `enablingTool: manage_workforce` | source-verified |
| Hired unavailable | `workerAvailable` (`labor.ts:465-476`) filters `availableOperatorIds` (`scheduler/index.ts:1929-1936`) | not bound | source-verified |
| Delegate/injured | `delegation.ts:715-721` | `OPERATOR_EXHAUSTED` | source-verified |
| Span | `delegation.ts:183-214` | `SPAN_EXCEEDED` | source-verified |
| Spend | `delegation.ts:725-731`; `workforce.ts:68-95` | `APPROVAL_REQUIRED` with `MAX_SPEND_AUTHORITY_CENTS` = 10,000,000 | source-verified |
| Round/phase | `runner/dispatcher.ts:1020-1045` | `ROUND_BUDGET_EXHAUSTED`, `PHASE_NOT_ALLOWED` | source-verified |
| Queued retry | `delegate_work_order` accepts `queued`/`proposed` orders and rebinds a qualified hand (`delegation.ts:705-743`) | recoverable | source-verified |

## Trace

- Public action: activation/delegation tools.
- Handler: activation registry; delegation registry.
- Engine mutation: none on rejection (returns the original state).
- Scheduler/Night: binding checks.
- Persisted state/invariants: unchanged on rejection.
- Observation/alert: code + data with enabling tool.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

- **OWN-05 (Low, shared with stage 4):** the day cap (12) and the Night band (18) are different gates
  for the same owner-day, and the shared seam cannot see owner order hours.

## Verdict

**Fully functional.** Overbooking is prevented, unavailable hands are excluded, and queued work is
recoverable; rejections name the next enabling tool.
