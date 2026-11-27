# Stage 4 — Nightly life and deadlines (forward contract)

Verdict: **pass** — delivery/payment deadlines are published and settlement runs at Night with non-destructive default/force-majeure paths. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Delivery/payment deadlines in observation | source-verified | `observe-alerts.ts:399-421` | pass |
| `settleDueForwardContracts` runs from market system | source-verified | `market-system.ts:46` | pass |
| `settleDueCollections` collects receivables once | source-verified | `marketing-contracts.ts:310` | pass |
| Force-majeure relief reconciles to `settled` | source-verified | `marketing-contracts.ts:944-1008` | pass |
| Buyer default books haircut + reputation | source-verified | `marketing-contracts.ts:941,1281` | pass |

## Full trace

- **Public tool/action + schema:** `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`, `get_contract_terms`.
- **Registration/availability:** advanced-systems tools phase `*`; no availability predicate.
- **Handler:** `marketing-contracts.ts` settlement functions; `advanced-systems.ts` claim/roll handlers.
- **Engine mutation:** status transitions, receivable removal, reputation record, notices.
- **Scheduler/Night:** market system night pass each of 365 days.
- **Persisted state/invariants:** contract status + delivery quantities validated.
- **Observation/alert:** `namedDeadlines` publishes `contract_delivery`/`contract_payment` with due day; enabling tool on roll/cancel.
- **Ledger/NAV:** default haircut is a permanent loss priced at published recovery rate.
- **Fix refs:** F-14 (settlement read enabling tool).
