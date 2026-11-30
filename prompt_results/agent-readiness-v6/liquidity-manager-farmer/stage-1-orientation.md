# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `finance.ts#get_upcoming_obligations/#project_cash_flow/#get_credit_status/#get_lender_status`; `observability.ts#get_nav_breakdown`; `observe.ts#get_financial_report`; `profit-levers.ts#get_profit_levers` | one entry each, `*` | source-verified |
| Reachable | `registry.ts#availableToolsForState` | no hidden prerequisite | source-verified |
| Executed | `dispatcher.ts:1291` → read handlers | read-only | source-verified |
| Effective | `finance/obligations-night.ts#upcomingObligationItems`; `lender.ts#borrowingBaseCents` | payable wall/NAV/covenants visible | source-verified |
| Observable | `buildObservation` | deadlines/enabling tools | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

All orientation reads are exposed and state-derived; both NAV bases and lender/credit status are visible. No finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
