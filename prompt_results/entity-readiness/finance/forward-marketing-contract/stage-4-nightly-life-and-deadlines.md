# Stage 4 — Nightly life and deadlines

Scope from section 3.4: the instrument's nightly/annual lifecycle (notice and payment days) with a specific deadline and a non-destructive missed-deadline path.

## Evidence matrix

| Trace leg | Evidence (exact symbol) | Evidence class |
|---|---|---|
| Tick caller | `src/farmbench/engine/systems.ts` registers `createMarketSystem(...)` in the `markets` slot of `CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/tick.ts#runTick` runs it each phase before `finance` | source-verified |
| Delivery settlement caller | `src/farmbench/engine/market-system.ts#createMarketSystem` calls `settleDueForwardContracts` every phase (delivery gate matches `deliverySlot` to phase) | source-verified |
| Deferred-pay collection | `settleDueForwardContracts` `duePayments` (evening only) → `settleDueCollections` (evening only); payment ledger once-key `DEFERRED-PAY:<id>` | source-verified |
| No separate finance Night pass | `src/farmbench/engine/finance-system.ts` and `src/farmbench/engine/finance/*` contain no forward-contract pass; contract lifecycle is entirely in the `markets` tick system | source-verified |
| Deadline wall (authoritative) | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (exported, cross-year): for `open` and `pending_payment` contracts pushes `contract:delivery:<id>` (`contract_delivery`) when `quantity − deliveredQuantity > 0`, and `contract:payment:<id>` (`contract_payment`, amount `receivableCents`) when `pending_payment` | source-verified |
| Deadline horizon | `src/farmbench/engine/observe-views.ts` filters `namedDeadlines` to `daysUntil ≤ NAMED_DEADLINE_HORIZON_DAYS` (60) and clamps overdue to `−7` with `overdue: true` | source-verified |
| Deadline in finance tool list | `src/farmbench/tools/registry/finance.ts` (deadline helper) adds `contract_delivery:<id>` → `get_contract_terms`, and `contract_appeal:<noticeId>` → `appeal_contract_default` for `CONTRACT_DEFAULT` notices | source-verified |
| Observation/alert | `get_contract_terms` (`quotes.ts`) is available `*`; `namedDeadlines` deadline rows carry `severity` and `enablingTool` | source-verified |
| Missed deadline | delivery gate uses `deliveryDay <= clock.day`, so an overdue contract remains due on every matching slot phase; shortfall is booked once and the contract closes | source-verified |
| Payment deadline | `paymentDay`/`paymentYearIndex` persisted; `pending_payment` → `settled` on evening at/after due day; cross-year handled by year comparison | source-verified |

## Full trace

1. **Lifecycle owner.** There is no finance-Night contract subsystem. `market-system.ts#createMarketSystem` (markets slot, every tick) steps the close, then calls `settleDueForwardContracts`.
2. **Delivery.** Matches `status === 'open'` and `(deliverySlot ?? 'evening') === clock.phase`; due when `deliveryYearIndex < yearIndex` or same year and `deliveryDay <= day`. Because a tool-created contract gets the channel slot (`morning` or `afternoon`), settlement lands at that phase on the due day.
3. **Payment.** A deferred-pay contract delivers into `receivables`; its status becomes `pending_payment`. `duePayments` runs only in the evening and compares `paymentYearIndex/paymentDay` with `(yearIndex, day)`; it credits `cash`, debits `receivables` (and `marketing` for a haircut), clears `receivableCents`, and moves `pending_payment → settled`.
4. **Deadlines.** `namedDeadlines` is the cross-year authority: it uses the persisted `deliveryYearIndex/deliveryDay` and `paymentYearIndex/paymentDay`, so a next-year delivery is visible once it is within the 60-day observation horizon (FWD-03 fixed).
5. **Missed deadlines are non-destructive.** If the agent has no grain by the delivery slot, the contract books the buyback penalty via `payOrAccrue` (cash where available, else accounts payable), writes `seller_shortfall:<id>`, emits `CONTRACT_DEFAULT` and sets `status: 'defaulted'`. It does not throw, does not block other contracts, and the buyback ledger is balanced. If the buyer is blacklisted, delivery is blocked (contract stays open with `CONTRACT_BUYER_BLOCKED` notice) rather than being penalised.
6. **Deadline actions.** `observe` surfaces `contract_delivery` on the 60-day wall; the *finance tool list* links it to `get_contract_terms`. The `namedDeadlines` row instead links it to `schedule_delivery`.

## Gate result

**Partially functional (source-verified).** The lifecycle and both deadlines exist, are state-derived and cross-year; the missed-delivery path is specific and non-destructive. Friction: the authoritative wall points delivery at `schedule_delivery` (FWD-10), and a force-majeure-relieved contract that reaches its delivery deadline crashes the invariant hub (FWD-05, shared with Stage 3).

## Findings touching this stage

- **FWD-05 (Critical, shared):** relieved contract → `settled` transition on the delivery day breaks `assertStateInvariants`.
- **FWD-10 (Medium):** `observe-alerts.ts#namedDeadlines` uses `enablingTool: 'schedule_delivery'` for `contract_delivery`; `schedule_delivery` books elevator receiving capacity and never settles a forward contract (the finance deadline list correctly uses `get_contract_terms`).
- **FWD-08 (Medium, shared):** the finance deadline list creates `contract_appeal:<notice>` for every `CONTRACT_DEFAULT` notice, but seller shortfall is the only producer of `CONTRACT_DEFAULT` and does not blacklist the buyer, so the appeal always fails.
