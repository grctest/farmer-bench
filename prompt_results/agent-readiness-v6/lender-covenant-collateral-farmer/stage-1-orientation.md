# Stage 1 — Orientation (lender-covenant farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_lender_status`, `get_credit_status`, `get_upcoming_obligations`: live NAV, covenant inputs/results, borrowing base, package gaps, review windows, rating, pending disbursements, what-if isolation.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_lender_status:1060`, `get_credit_status:938`, obligations at `finance.ts:203-207`. | source-verified |
| Reachable | Provider-visible status reads; what-if args isolated from authoritative state. | source-verified |
| Executed | Dispatcher `invokeTool:901` routes reads; no mutation. | source-verified |
| Effective | `lenderReadoutExtras:1106` computes guarantee quote from `guaranteePricingCents:1032`; live vs what-if separated. | source-verified |
| Observable/recoverable | Obligation deadlines with enabling tools (`finance.ts:203-207`). | source-verified |
| Settled/durable | Read-only. | source-verified |
| Repeatable/economical | Pure reads; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_lender_status(whatIf?, guaranteePct?, rating?, ...)`, `get_credit_status`, `get_upcoming_obligations`.
- **Registration/availability:** `finance.ts#financeToolEntries:255`; `TOOL_REGISTRY:579`, `availableToolsForState:715`.
- **Handler:** finance read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** obligations derived from `lending-night.ts` and finance lifecycle entries.
- **Persisted state/invariants:** covenants, packages, disbursements; `assertNavBreakdownReconciles:1084`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** NAV from `scoreFarmRun:968`; no posting at read time.
- **Exact symbols:** `src/farmbench/tools/registry/finance.ts:203,938,1060`; `src/farmbench/engine/lender.ts:1032,1106`; `src/farmbench/engine/scoring.ts:1084`.

## Positive path
Open lender status with what-if guarantee pct; assert quote does not change authoritative state.

## Negative / guard path
Open status with an incomplete package; assert gaps and enabling tool are disclosed before covenant check.

## Findings raised in this stage
None (M-43-3 guarantee quote fixed and re-verified here).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
