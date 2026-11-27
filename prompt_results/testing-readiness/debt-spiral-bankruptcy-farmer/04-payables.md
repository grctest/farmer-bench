# Stage 4 — Payables

**Verdict: GUARDED for visibility, PARTIAL for remedies.** The payable wall and cash-flow projection show the shortfall before failure, but they exclude inflows and never name the tool that would clear the failed payment.

## Intent (docs)

`lat.md/finance.md#Obligations, tax, and bankruptcy` says `get_upcoming_obligations` aggregates scheduled payables, term loans, premiums, lease rent, wages payable and property-tax installments into a horizon-sorted wall via `upcomingObligationItems`, that the same items feed `Observation.cashFlow` every round, and that `project_cash_flow` reports the projected balance/shortfall with a high-severity `finance` alert when payables exceed cash. `lat.md/tool-catalog.md#Money and risk` lists these tools.

## Code trace

- `src/farmbench/engine/finance/obligations-night.ts:54` `upcomingObligationItems(state, horizonDays = 30)` — clamps horizon to 1–365 (`:58`), pushes wages payable (`:76-102`), scheduled `contractor_booking`/`lease_payment`/`coop_capital_call` (`:45-49`, `:103-113`), recorded obligations (`:114-129`), term loans (`:130-142`), crop premiums (`:143-154`), non-crop renewal premiums (`:155-179`), lease-rent installments on days 1/215 (`:180-199`), property-tax installments on days 31/214 (`:200-229`), and `mandatoryPaymentFailure` (`:230-241`). Sorts by due ordinal/kind/id (`:242-248`), returns `totalCents` and `overdueCents` (`:249-260`).
- **Explicitly excludes inflows** — the tool description at `src/farmbench/tools/registry/finance.ts:882` states "Receivables, prepaid deliveries and parked limit orders are excluded."
- `src/farmbench/tools/registry/finance.ts:931` `project_cash_flow` — `projectedBalanceCents = state.finance.cashCents - obligations.totalCents` (`:972-973`), `shortfallCents = max(0, −projected)` (`:981`), `critical = projected < 0` (`:982`), plus `buildCashFlowReport(state.ledger)`.
- `src/farmbench/engine/observe.ts#buildObservation` publishes the 14-day payable/cash-runway view and a high-severity finance alert when payables exceed cash (per `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/tools.md#Observations`).
- `src/farmbench/engine/finance/obligations-night.ts:277` `leaseRentNight` and `:381` `propertyTaxNight` — when a shortfall exists and no earlier candidate, set `ctx.paymentFailureCandidate` (`:293-300`, `:411-421`) in the shared Night context (`src/farmbench/engine/finance/night-context.ts:25`), consumed by `covenantsNight` (`finance/lending-night.ts:108-114`). This is the bridge from "payable missed" to "bankruptcy reason".
- `src/farmbench/tools/registry/finance.ts:877` `get_upcoming_obligations` — read-only, accepts `horizonDays` 1–365, `VALIDATION_ERROR` otherwise.

## Observed gates / codes (real seed-1 probe output)

| Probe | Result |
|---|---|
| Dispatcher `get_upcoming_obligations {horizonDays:30}` on opening state | `OK`, one item `lease-rent-home_place_40-0-1` 450,000c due day 1; `totalCents:450000`, `deadlines:[{id:'fsa_election', dueDay:30, enablingTool:'apply_grant'}]` |
| After two micro draws, dispatcher `get_upcoming_obligations {horizonDays:30}` | `OK`, now includes `term-loan-EMERG-MICRO-0-1-1` 500,000c due day 11 and the second micro loan — **the wall grows before the due date** |
| Dispatcher `project_cash_flow {horizonDays:30}` on opening state | `OK`, `cashOnHandCents:10000000`, `projectedBalanceCents:9550000`, `shortfallCents:0`, `critical:false`, `ledgerCashFlow{netCents:10000000, postingCount:1}` |
| Engine: cash −500,000c, payables 1,450,000c (lease 450k + term loan 1M) | `projectedBalanceCents:−1,950,000`; the shortfall is computed **before** the Night that fails the lease payment |
| Dispatcher after draining to −500,000c, `project_cash_flow` | `OK` with the lease-rent and micro-loan items and cash on hand −500,000c; `get_observation` shows `cashCents:−962347` under the forced basis after the failure |
| Dispatcher at terminal, `get_upcoming_obligations {}` | still `OK` (`items:[]`, `deadlines` includes `fsa_election`) — reads survive bankruptcy |
| `get_upcoming_obligations {horizonDays:0}` | `VALIDATION_ERROR` `"horizon must be an integer from 1 to 365 days"` |

## Is the agent told the enabling remedy?

Partly. The wall item `label` describes the obligation ("Lease rent … installment 1", "Term loan … balance due") and the `deadlines` array carries `enablingTool` for some items (e.g. `fsa_election → apply_grant`), but the payable items themselves have no `enablingTool`. The failed payment is recorded as `mandatory_payment_failure` and pushed as an overdue item (`:230-241`), yet no tool is named to clear it (`pay_payroll`, `pay_estimated_tax`, `repay_operating_line`, `refinance_loan` exist but are not advertised in the alert). Inflows are deliberately omitted, so an agent cannot offset a known claim/grant receivable against the wall — a gap also recorded by the risk-first audit.

## Cross-relevance (agent-readiness-v2)

- `agent-readiness-v2/land-expansion-leasing-farmer/stage-7-settlement-and-profit.md` — verifies `get_upcoming_obligations`/`project_cash_flow` aggregate the real wall with a state-derived shortfall and a high-severity observation alert; confirmed here.
- `agent-readiness-v2/risk-first-insurance-farmer/stage-6-settlement.md` item 5 — "**No agent-visible receivables preview**: `get_upcoming_obligations` deliberately excludes inflows, so the agent cannot preview when an approved claim or grant will land." Confirmed by the tool description at `finance.ts:882`.
- `agent-readiness-v2/pure-tenant-farmer/stage-4-rent-and-settlement.md` — confirms lease-rent installments and the day-1/215 payable wall; this audit also observed the 450,000c day-1 rent.

## Proposed fix (prose only — not implemented)

1. `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations`/`#project_cash_flow`: add an `inflows` section (approved grants/claims, scheduled receivables) or a `netProjectedBalanceCents` that includes them, while keeping the gross payable wall unchanged for comparability.
2. `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`: add `enablingTool` to each item kind (`lease_rent` → `pay_obligation`/`settle_crop_share`, `term_loan` → `repay_operating_line`/`refinance_loan`, `payroll` → `pay_payroll`, `property_tax` → `pay_estimated_tax`) and surface it through `buildObservation`.
3. Add a single `pay_obligation {itemId}` tool (or document the existing per-kind tools in the `mandatory_payment_failure` alert) so a shortfall has a reachable remedy before `covenantsNight` promotes it to `mandatoryPaymentFailure`.

See `findings-and-fixes.md` F-08 (Medium).
