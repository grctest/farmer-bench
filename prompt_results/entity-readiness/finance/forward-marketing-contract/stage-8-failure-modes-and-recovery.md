# Stage 8 — Failure modes and recovery

**Stage verdict: Not functional for the two advertised recovery paths; partially functional for rejection handling.** Insufficient cash, blacklist, capacity, moisture, invalid dates, no market quote and forged terms all fail specifically and non-destructively; missed delivery and buyer default have non-destructive money paths. But `cancel_forward_contract` and `claim_force_majeure` write statuses the invariant rejects, so both recovery tools are dead through the dispatcher (FWD-2026-01), and the buyback lien notice advertises an unenforced mechanism (FWD-2026-06).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| Insufficient cash (min-price fee, appeal fee, negative cancel net) | `marketing-contracts.ts:631-637`, `market-channels.ts:309-318`, `advanced-systems.ts:1835-1844` | source-verified | specific `INSUFFICIENT_FUNDS`, enabling `borrow_operating_line`, no posting |
| Ineligible collateral / pledged lot at delivery | `marketing-contracts.ts:1186-1194`, `lender.ts#lienSaleGuard` | source-verified | skipped, counted, notice with `pay_off_lien` |
| Missed notice / missed delivery | `settleDueForwardContracts:1367-1451`, `payOrAccrue` | source-verified | buyback payable + `CONTRACT_DEFAULT`, non-destructive |
| Covenant breach | `lender.ts#checkLenderCovenants`, `#covenantRemedy`, `finance/lending-night.ts#covenantsNight` | source-verified | priced, 7-day cure, default after 313 |
| Caller-forged price / floor / basis | `signForwardContract:533-621`, `priceHtaContract:763-807`, `sellSpotLot(engineDerived=true)` | source-verified | ignoredArgs or bounded clamp; no caller economics reach state |
| Duplicate settlement | `settleDueForwardContracts` filters `status === 'open'` / `deliverySlot === phase`; contracts are settled in place | source-verified | non-destructive on replay |
| Blocked sale | `buyerStandingBlock` in `settleDueForwardContracts:1118-1135`; `SALE_REQUIRES_LIEN_RELEASE` at outlets | source-verified | `CONTRACT_BUYER_BLOCKED` notice, no shortfall assessed |
| Cancel recovery | `advanced-systems.ts#cancelForwardContractTool` → `cancelledForwardTerms` → `invariants.ts:1805` | source-verified | **dead** → FWD-2026-01 |
| Force-majeure recovery | `advanced-systems.ts#claimForceMajeureTool` → `relievedForwardTerms` → `invariants.ts:1805` | source-verified | **dead** → FWD-2026-01 |
| Buyback lien notice | `marketing-contracts.ts:1412-1448` | source-verified | misleading → FWD-2026-06 |

## Complete trace

- **Public tool / action / schema.** Recovery tools: `cancel_forward_contract` (order 122.6, domain markets, action `cancel_contract`, phase `*`), `claim_force_majeure` (advanced-systems group, order 122.7, domain `markets`, phase `*`), `roll_forward_contract` (order 122.5), `appeal_contract_default` (market-channels, order 79), `file_force_majeure` (compliance, order 39.5), `pay_off_lien`/`release_lien` (finance-credit aliases). Their generated schemas admit `contractId`/`contract_id` via `COMMON_TOOL_ARG_KEYS`; `roll_forward_contract`'s advertised option-style keys are drift (FWD-2026-07).
- **Registration / availability.** All single registrations; `TOOL_BY_NAME` uniqueness assertion. `appeal_contract_default` is gated by a persisted blacklist entry at handler level, not at availability level, so the rejection code is specific.
- **Dispatcher boundary.** `runner/tool-validation.ts#validateToolArgs` checks schemas; `normalizeToolArgKeys` mirrors aliases; `invokeToolCore` calls the handler; `dispatcher.ts:1618-1634` calls `assertStateInvariants(nextState)` and converts a throw to `VALIDATION_ERROR / INVARIANT_VIOLATION` with the original state retained. **This is the boundary that kills both recovery tools.**
- **Handler.** `cancelForwardContractTool` validates contract id/open status/quote, computes `contractCancelOutcome` with bounded fee override, checks cash for a negative net, posts one or two balanced ledger entries, then writes `cancelledForwardTerms`. `claimForceMajeureTool` requires a filed state record and evidence, then writes `relievedForwardTerms`. `appeal_contract_default` posts its fee and restores standing/reputation/markers.
- **Engine mutation.** Intended mutations (ledger postings, status change, ledger `marketing`/`cash` lines) are computed but **not committed** for cancel/relief because the post-call invariant rejects the state. The shortfall/other rejection paths post through `payOrAccrue` and remain valid.
- **Scheduler / Night caller.** `settleDueForwardContracts` is the phase-driven failure processor; `covenantsNight` handles covenant default; no scheduler work order is involved.
- **Persisted state / invariants.** `state/invariants.ts:1805` status whitelist; `:1824-1851` status arithmetic; `reputation.ts`/`buyer-standing.ts` for standing; `programsState.applications` for markers.
- **Observation / alert.** `CONTRACT_DEFAULT`, `BUYER_DEFAULT`, `BUYER_DEFAULT_WRITE_OFF`, `CONTRACT_BUYER_BLOCKED`, `FORCE_MAJEURE_RECONCILIATION`, `APPEAL_GRANTED`, `APPEAL_DENIED` notices; `enablingTool` hints `pay_off_lien`, `borrow_operating_line`, `appeal_contract_default`, `file_force_majeure`, `get_market_standing`.
- **Ledger / NAV settlement.** Valid paths are balanced; the dead cancel/relief paths post nothing in practice. `payOrAccrue` prevents cash truncation; `recordBuyerSale` only credits standing on a clean full delivery.

## Findings

- FWD-2026-01 (Critical): cancel and force-majeure recovery are advertised but dead.
- FWD-2026-06 (Medium): buyback lien is an orphan scheduled item; notice overstates enforcement.
- FWD-2026-03 (High): buyer default is misattributed from a seller shortfall.
- FWD-2026-05 (Medium): double standing hit.
- FWD-2026-07 (Low): schema drift on roll/price-hta aliases.

## Resolved since prior audit

- **FWD-D (buyback cash gate):** resolved — `payOrAccrue` makes the missed-delivery path non-destructive; no cash mint and no silent sweep.
