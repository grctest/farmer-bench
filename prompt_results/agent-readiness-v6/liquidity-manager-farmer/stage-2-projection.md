# Stage 2 — Projection

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `finance.ts#project_cash_flow:873` phase `*`, readOnly | one entry | source-verified |
| Reachable | declared closed schema, `horizonDays` 1–365 | validated | source-verified |
| Executed | `finance.ts:913-916` | payables-only math | source-verified |
| Effective | `basis`, `receivablesModeled:false`, shortfall, historical ledger | not an income forecast | source-verified |
| Observable | description says so explicitly (`:878-879`) | strongly disclosed | source-verified |
| Settled | read-only | source-verified |
| Repeatable | second call deterministic | source-verified |

## Complete trace

`project_cash_flow` subtracts horizon-sorted known payables from cash on hand and returns a historical ledger report; receivables and scheduled income are deliberately not modeled. Finding: **V34-03 (Low)** — naming drift only, with strong disclosure.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
