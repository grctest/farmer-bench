# Stage 7 — Observation and alerts

**Stage verdict: Partially functional.** `get_contract_terms`/`get_contract_settlement` disclose positions, terms, next payment and enabling tools, and `namedDeadlines` gives cross-year delivery/payment deadlines. The `buildObservation` `contracts` slice mislabels elevator receipts as contract settlement receipts and omits positions/terms/collateral (FWD-2026-04).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `get_contract_terms` discloses positions, terms, next payment/deadline and enabling tool | `quotes.ts#getContractTerms` (contract rows, enabling `roll_forward_contract`/`cancel_forward_contract`) | source-verified | present |
| `get_contract_settlement` discloses priced lines | `quotes.ts#getContractSettlement:778-813` | source-verified | present |
| Cross-year delivery/payment deadlines are observable | `observe-alerts.ts#namedDeadlines:626-653`, `#daysUntilYearDay:575-582` | source-verified | present |
| `buildObservation` discloses the contract position and collateral status | `observe-views.ts:1922-1938`, `observe.ts:2460-2470` | source-verified | **fails** → FWD-2026-04 |
| Buyer blacklist / appeal readiness is observable | `observe-views.ts:1904-1937`, `observe-alerts.ts:3258` | source-verified | present |
| Enabling-tool references are validated | `enabling-tool-integrity.ts#validateRegisteredToolReference`, `registry.ts:973` | source-verified | present |
| Deadline wall uses authoritative registry names | `namedDeadlines.push` calls `validateRegisteredToolReference` | source-verified | present |

## Complete trace

- **Public tool / action / schema.** Reads: `get_observation` (`observeToolEntries`, order 0, phase `*`), `get_upcoming_obligations` (`finance.ts`), `get_contract_terms`/`get_contract_settlement` (`quotes.ts`, order 75.1/75.2, phase `*`), `get_market_standing`, `get_lender_status`, `get_force_majeure`. Their generated schemas admit the `contractId`/`contract_id` filter through `COMMON_TOOL_ARG_KEYS`.
- **Registration / availability.** `observeToolEntries` starts at order 0 and all observation tools are phase `*` (`tool-catalog.md#Observation and memory`); no prerequisite gate. `namedDeadlines` reads `state.market.contracts` without a phase filter.
- **Dispatcher boundary.** Read-only tools are not dry-run wrapped (observe domain excluded); `invokeToolCore` returns `state` unchanged, so no invariant mutation rejection path.
- **Handler.** `getContractTerms` returns each persisted contract plus per-crop spot, offer price, fee bands and enabling tools; `getContractSettlement` returns price, grade-relevant shrink/drying, shortfall, settlement and status. `buildObservation` merges `namedDeadlines` into `Observation.deadlines` and `buildSalesObservationSlices` into `Observation.contracts`.
- **Engine mutation.** None.
- **Scheduler / Night caller.** `namedDeadlines` is called from the observation projection; `get_upcoming_obligations` builds the same payable wall from `finance.ts:260-306` and `upcomingObligationItems`. No Night mutation.
- **Persisted state / invariants.** All rows derive from `state.market.contracts`, `state.extendedSystems.marketSalePaths`, `state.programsState.applications`, `state.forceMajeure`, `state.notices`; `invariants.ts:1752-1854` guarantees the shape.
- **Observation / alert.** Deadlines: `contract_delivery` (enabling `schedule_delivery`) and `contract_payment` (enabling `get_contract_settlement`, amount = receivable). Alerts: `CONTRACT_DEFAULT` (enabling `pay_off_lien` when lien-blocked), `BUYER_DEFAULT`, `contract:blacklist:<buyer>` (enabling `appeal_contract_default`). The `contracts` slice publishes `feeBands`, `settlementReceiptsCents`, `defaultMarkers`, `blacklistedBuyers`, `appealEvidenceReady`, `enablingTool: 'get_market_standing'`.
- **Ledger / NAV settlement.** The `settlementReceiptsCents` figure is currently summed from elevator settlements (FWD-2026-04) rather than contract receipts; no posting is caused by the read.
- **Economics.** `spotCents`/`offerCents` come from `marketPrice`/`forwardOfferPriceCents`; fee bands from `contractFeeBandMenu`; no caller-supplied economics.

## Findings

- FWD-2026-04 (Medium): `Observation.contracts.settlementReceiptsCents` is sourced from `state.elevator?.settlements`, not forward-contract settlement; open positions, terms, next payment and lien status are absent from the slice, and its enabling tool is `get_market_standing`.

## Resolved since prior audit

- **FWD-03:** next-year delivery now appears in the authoritative `namedDeadlines` wall with `daysUntilYearDay` cross-year arithmetic; do not re-report.
- **FWD-01/FWD-02:** the contract terms readout uses per-contract crops and state-derived force-majeure evidence; both caveats are not reproduced in current source.
