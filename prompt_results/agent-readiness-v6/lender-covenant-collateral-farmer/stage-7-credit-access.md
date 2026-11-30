# Stage 7 — Credit access (lender-covenant farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Reconcile applications, scheduled disbursements, term loans, operating line, interest, waiver/default fees, cash, debt, receivables and NAV across clean, breached and denied-credit seasons.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_lender_status`, `get_credit_status`, `get_nav_breakdown` registered. | source-verified |
| Reachable | State derived from covenants, pledges and credit events. | source-verified |
| Executed | Disbursements settle once; fees post via `postLedgerEntry:141`. | source-verified |
| Effective | NAV reconciles pledged assets/liabilities at `assertNavBreakdownReconciles:1084`; M-43-1/2 distort base and notices. | source-verified |
| Observable/recoverable | Status/observation reads disclose credit state. | source-verified |
| Settled/durable | `assertStateInvariants:115`, `assertNavBreakdownReconciles:1084`. | source-verified |
| Repeatable/economical | **Not established**: no authorized fixed-seed persona run; baseline belongs to scripted driver. | committed-artifact |

## Complete trace
- **Tool/action/schema:** `get_lender_status`, `get_credit_status`, `get_nav_breakdown`, `get_upcoming_obligations`.
- **Registration/availability:** finance/observability registry; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; settlement handlers in stages 2–6.
- **Engine mutation:** covenant/lien/credit state, disbursements.
- **Scheduler/Night caller:** `lending-night.ts#interestAccrualNight:64`, `#covenantsNight:147`; `finance.ts#settleDueCreditDisbursements:668`.
- **Persisted state/invariants:** `assertStateInvariants:115`, `assertNavBreakdownReconciles:1084`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** as listed; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed covenant-keeping season: assert uninterrupted credit and higher NAV than the breached control.

## Negative / guard path (proposed, not executed)
Breach/denial season: assert fees, rating events and NAV effects once; M-43-1/M-43-2 distort collateral and notice ids.

## Findings raised in this stage
E-43-1 (economic not verifiable). Lender support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — E-43-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
