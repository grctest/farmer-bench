# Stage 4 — Nightly life and deadlines

**Stage verdict: Partially functional.** The instrument's lifecycle is a per-phase engine pass with concrete delivery and payment deadlines and a non-destructive shortfall path. It has no margin/premium-accrual mechanic (forward-contract terms do not define one), and the force-majeure relief deadline path is dead (FWD-2026-01).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Night/phase caller exists for delivery settlement | `market-system.ts#createMarketSystem:548` calls `settleDueForwardContracts` every phase | source-verified | present |
| Deferred-pay collection runs on evening phases only | `marketing-contracts.ts#settleDueCollections:327`, invoked at `:1040` | source-verified | present |
| Delivery deadline is disclosed with a specific day and enabling tool | `observe-alerts.ts#namedDeadlines:626-653`; `finance.ts:290-298` | source-verified | present |
| Cross-year distance uses absolute-day arithmetic | `observe-alerts.ts#daysUntilYearDay:575-582` | source-verified | present |
| Missed delivery has a non-destructive path (buyback payable + notice) | `marketing-contracts.ts:1330-1451`, `ledger.ts#payOrAccrue` | source-verified | present |
| Force-majeure relief changes the contract and survives validation | `advanced-systems.ts#claimForceMajeureTool` + `state/invariants.ts:1805` | source-verified | **fails** → FWD-2026-01 |
| `file_force_majeure` derives tick evidence from state | `registry/compliance.ts:869-925`, `marketing-contracts.ts#fileForceMajeureRecord` | source-verified | present |

## Complete trace

- **Public tool / action / schema.** Deadline reads: `get_contract_terms`, `get_contract_settlement`, `get_upcoming_obligations` (`finance.ts`), `get_observation` (deadlines slice). Lifecycle mutations: `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`, `file_force_majeure`. `file_force_majeure` has a hand-written closed schema declaring `evidence` required and the tick arguments as aliases; the handler ignores numeric tick overrides and derives `zeroTicks = fields.filter(f => !f.trafficable).length * 4`.
- **Registration / availability.** `file_force_majeure` is order 39.5, domain `compliance`, phase `*`; the contract reads are phase `*`; `roll_forward_contract`/`cancel_forward_contract` are order 122.5/122.6, domain `markets`, phase `*`; `claim_force_majeure` is in `advancedSystemsToolEntries`. All are single registrations.
- **Dispatcher boundary.** `validateToolArgs` against generated or declared schemas; `normalizeToolArgKeys`; `invokeToolCore`; post-mutation `assertStateInvariants` at `dispatcher.ts:1620`.
- **Handler.** `market-system.ts#createMarketSystem` is the system-level driver; it calls `settleDueForwardContracts` on morning/afternoon/evening/night. The handler-level force-majeure writer `advanced-systems.ts#claimForceMajeureTool` requires an open contract, a filed state record with inspector sign-off/weather evidence, and ignores caller booleans.
- **Engine mutation.** `settleDueForwardContracts` filters `dueContracts` on `deliverySlot === postingClock.phase` and due year/day, then delivers available lots and books revenue/shortfall; `duePayments` (evening only) pays deferred receivables; `relievedDue` performs the force-majeure reconciliation posting; `settleDueCollections` books delayed recoveries. HtaPriced contracts keep their locked price; unpriced HTAs, basis and min-price resolve against the delivery-day quote.
- **Scheduler / Night caller.** No `scheduler` work order is bound to contract delivery; the deadline wall's `enablingTool: 'schedule_delivery'` points at the logistics booking, while settlement itself is automatic. `covenantsNight` runs later in `finance-system.ts` (line 192) after `createFinanceSystem`'s finance passes.
- **Persisted state / invariants.** Contract status and settlement fields on `state.market.contracts`; `state.scheduled` for `collection` and the orphan `contract_buyback_lien`; `state.notices` for `CONTRACT_DEFAULT`, `BUYER_DEFAULT`, `FORCE_MAJEURE_*`; `state.forceMajeure` for the filing. Invariants at `state/invariants.ts:1752-1854`.
- **Observation / alert.** `namedDeadlines` publishes `contract:delivery:<id>` (kind `contract_delivery`, enabling `schedule_delivery`) for any `open`/`pending_payment` contract with undelivered quantity, and `contract:payment:<id>` (kind `contract_payment`, amount = receivable, enabling `get_contract_settlement`) for `pending_payment`. `daysUntilYearDay` handles next-year dates.
- **Ledger / NAV settlement.** All postings through `postLedgerEntry`/`payOrAccrue`; deferred receivable is credited on delivery and debited at payment; `computeNav` includes receivables at par; `deferredSaleClawbackCents` applies at terminal settlement.
- **Economics.** No accrual/margin/premium-decay helper exists for `ForwardMarketingContract`; the instrument's time-dependent economics are the deferred-pay payment day, force-majeure fee reconciliation and the shortfall buyback adder. These are all state-derived. The prompt's stage-4 mention of "margin/premium decay" applies to futures/options, not to this instrument.

## Findings

- FWD-2026-01 (Critical): `claim_force_majeure` writes `relieved`, rejected by the invariant; the relief reconciliation path at lines 1041-1100 is therefore unreachable through the dispatcher.
- FWD-2026-06 (Medium, see stage 8): the buyback lien scheduled item has no Night consumer.

## Resolved since prior audit

- **FWD-03 (next-year delivery in deadline wall):** resolved — `namedDeadlines` now iterates all `open`/`pending_payment` contracts without a same-year filter and `daysUntilYearDay` computes cross-year distance. `get_contract_terms` remains an enabling tool on the finance payable wall for current-year deliveries.
