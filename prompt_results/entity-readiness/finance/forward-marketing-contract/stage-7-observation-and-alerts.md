# Stage 7 — Observation and alerts

Scope from section 3.7: `get_contract_terms` and `buildObservation` disclose the position, its terms, next payment/deadline, collateral status and the next enabling tool.

## Evidence matrix

| Surface | Trace (exact symbol) | What it discloses | Evidence class |
|---|---|---|---|
| `get_contract_terms` | `src/farmbench/tools/registry/quotes.ts#getContractTerms`, phase `*`, read-only | full persisted contract (status, quantities, delivery/payment dates and slot, basis/floor variant, capacity, moisture spec, settlement), live `spotCents`, `offerCents`, `feeBands`, force-majeure `claim`, top-level `enablingTool: 'cancel_forward_contract'`, per-row `enablingTool: 'roll_forward_contract'` | source-verified |
| `get_contract_settlement` | `quotes.ts#getContractSettlement`, phase `*` | per-contract settlement lines, status, `receivableCents`, `enablingTool: 'get_contract_terms'` | source-verified |
| Deadline wall (`buildObservation.deadlines`) | `observe-alerts.ts#namedDeadlines` → `observe-views.ts` (60-day horizon, overdue clamped to −7) | `contract_delivery` for open contracts with undelivered quantity; `contract_payment` for `pending_payment` with `receivableCents`; `severity`, `enablingTool` | source-verified |
| `buildObservation` slices | `observe-views.ts#buildSalesObservationSlices` | `slices.contracts` (fee bands, defaults, blacklist, appeal evidence) only when `marketSalePaths.contracts > 0` or a default marker/evidence exists; `slices.lender` via `observe.ts#lenderObservation` (open covenant breaches, pledged ids, payoff/release readiness) | source-verified |
| Alerts | `observe-alerts.ts` blacklist alert loop (`contract:blacklist:<buyer>`, `get_market_standing`); `CONTRACT_DEFAULT` notices surface in the inbox (only actionable when lien-blocked) | blacklisted buyer + enabling tool | source-verified |
| `get_market_standing` | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`get_market_standing` entry) | defaults, blacklist, counterparty standing, direct sales | source-verified |
| `get_lender_status` / covenant readout | `observe.ts#lenderObservation`; `finance-credit.ts` | open covenant breaches and pledged collateral | source-verified |

## Full trace

1. **Position + terms.** `get_contract_terms` is the full readout; every value comes from `state.market.contracts` plus live `marketPrice`/`forwardOfferPriceCents` and `contractFeeBandMenu()`. It is available in every phase.
2. **Next deadline.** `namedDeadlines` emits `contract_delivery:<id>` with `dueYearIndex/dueDay` from the contract, severity by proximity, and `enablingTool`. `contract_payment:<id>` adds `receivableCents` as `amountCents` and points at `get_contract_settlement`. Both enter `buildObservation.deadlines` within 60 days; a missed due day is flagged `overdue` (clamped at −7).
3. **Collateral status.** There is no contract-level "collateral status" field. Pledged lots are published separately by `observe.ts#lenderObservation` (`pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `pledgedLots`) and by `get_lender_status`; the agent must join lot ids to contracts itself. This is a disclosure gap, not a hidden gate: `lienSaleGuard` blocks a pledged lot at delivery regardless.
4. **Next enabling tool.** `get_contract_terms` gives `cancel_forward_contract` at top level and `roll_forward_contract` per row (always, even for closed contracts). `get_contract_settlement` gives `get_contract_terms`. The finance deadline list gives `get_contract_terms` for `contract_delivery`; the authoritative `namedDeadlines` wall gives `schedule_delivery`.
5. **Observation slice reachability.** `slices.contracts` is gated on `state.extendedSystems.marketSalePaths.contracts > 0` (or defaults/appeal evidence). Nothing in current source increments `marketSalePaths.contracts`, so after signing a forward contract the compact contracts slice is not emitted; the position is visible through `deadlines` and `get_contract_terms`.
6. **Hidden covenant breach?** Not hidden: `lenderObservation` and `get_lender_status` publish open breaches. There is no margin call for a forward contract (no margin concept).

## Gate result

**Partially functional (source-verified).** Terms, dates and standing are disclosed from state; deadlines exist cross-year. Agent friction remains: wrong enabling tool on the authoritative wall (FWD-10), dead-end appeal deadline (FWD-08), no contract-level collateral join (noted), and the observation contracts slice is not populated after signing (FWD-14).

## Findings touching this stage

- **FWD-14 (Low):** `marketSalePaths.contracts` is never incremented, so `slices.contracts` does not appear after signing a forward contract.
- **FWD-15 (Low):** `get_contract_terms` always advertises `roll_forward_contract` per row, even where roll would fail (`PRECONDITION_FAILED` for settled/defaulted).
- **FWD-10 (Medium, shared):** `namedDeadlines` contract delivery points at `schedule_delivery`.
- **FWD-08 (Medium, shared):** `contract_appeal` deadline is un-actionable for seller-shortfall defaults.
