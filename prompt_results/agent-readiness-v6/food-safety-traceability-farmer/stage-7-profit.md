# Stage 7 — Profit (food-safety farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Reconcile rejected/completed sales, fines, inventory removal, receivables, cash and NAV over clean and deliberately blocked cycles; separate technical gate support from persona economics.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_nav_breakdown` and market/status reads registered. | source-verified |
| Reachable | State derived from recorded sales and gates. | source-verified |
| Executed | Sales post cash/receivables and remove inventory once; fines post once (`:631-644`). | source-verified |
| Effective | Scoring reads inventory/cash/liabilities through `scoreFarmRun:968`; no direct audit-credit inflation. | source-verified |
| Observable/recoverable | `get_nav_breakdown`, `get_observation`. | source-verified |
| Settled/durable | `postLedgerEntry:141`, `assertStateInvariants:115`, `assertNavBreakdownReconciles:1084`. | source-verified |
| Repeatable/economical | **Not established**: no authorized fixed-seed 365-day persona run; committed reference belongs to scripted driver. | committed-artifact |

## Complete trace
- **Tool/action/schema:** `get_nav_breakdown`, `get_market_prices`, `get_food_safety_status`, `get_chain_audit`.
- **Registration/availability:** observability/w3/market registry entries; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; sale handlers described in stage 5.
- **Engine mutation:** sale settlement, fine markers, inventory removal.
- **Scheduler/Night caller:** receivable collection, delivery-window misses and processing settlement in `market-system.ts`; scoring at `scoreFarmRun:968`.
- **Persisted state/invariants:** `assertStateInvariants:115`, `assertNavBreakdownReconciles:1084`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** `ledger.ts#postLedgerEntry:141`; `scoring.ts#scoreFarmRun:968`.
- **Exact symbols:** as listed; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed clean season: all sales pass gates, no fines, NAV exceeds the blocked control.

## Negative / guard path (proposed, not executed)
Deliberately blocked season: one treated same-species herd raises H-37-1 blocks; assert fines posted once and NAV loss attributed.

## Findings raised in this stage
E-37-1 (economic not verifiable). Technical gate support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — E-37-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
