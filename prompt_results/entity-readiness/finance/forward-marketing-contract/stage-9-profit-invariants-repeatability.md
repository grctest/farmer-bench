# Stage 9 — Profit, invariants and repeatability

**Stage verdict: Partially functional (technical support); Economic viability Not verifiable.** Source shows balanced cash/receivable/NAV postings and cross-year persistence of contract rows, but no authorized fixed-seed run was performed and the recovery paths are dead (FWD-2026-01), so a full 365-day loop cannot be claimed as executed end to end.

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Cash and receivables post once per contract event | `marketing-contracts.ts#settleDueForwardContracts`, `#settleDueCollections`, `ledger.ts#postLedgerEntry`, `#payOrAccrue` | source-verified | present |
| Ledger rejects unbalanced postings | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | present |
| Receivables enter NAV at par; deferred clawback at terminal | `scoring.ts#computeNav:811-849`, `#deferredSaleClawbackCents:1597`, `#terminalSettlementPayout` | source-verified | present |
| `runTick` validates state and persists across ticks/years | `tick.ts#runTick:83,117`, `state/invariants.ts#assertStateInvariants` | source-verified | present |
| Contracts persist across year boundary | `state.market.contracts` in FarmState; `namedDeadlines` cross-year; `daysUntilYearDay` | source-verified | present |
| Second-season repeatability of the position/standing | standing in `state.reputation`/`state.extendedSystems`, contracts retained in state | source-verified | structurally supported, not runtime-probed |
| Fixed-seed 365-day reachability without harness faults | no probe permitted | source-verified (absence of evidence) | **not verifiable** |
| Entity profitability | no run, no cash-flow reconciliation artifact | — | **not verifiable** |

## Complete trace

- **Public tool / action / schema.** Reads used to reconcile a season: `get_cash_flow_statement`, `get_balance_sheet`, `get_nav_breakdown`, `get_contract_settlement`, `get_upcoming_obligations`, `get_market_standing`, `get_observation`. All are registered once; `get_cash_flow_statement`/`get_balance_sheet` come from `financeTaxToolEntries` (orders 26/27) and are phase `*`.
- **Registration / availability.** `finance.ts#financeToolEntries`, `finance-tax.ts#financeTaxToolEntries`, `quotes.ts#quotesToolEntries`, `observe.ts#observeToolEntries`; single registrations and phase filters as documented.
- **Dispatcher boundary.** `runner/dispatcher.ts#invokeToolCore` validates and invokes; post-mutation invariant at `:1620`; `effects.ts:115`, `tick.ts:117` and snapshot storage re-run the hub.
- **Handler.** The season's cash-flow chain: min-price fee at signing → (optional) HTA/basis/min-price fee or roll/cancel fee → delivery sale via `sellSpotLot` → shortfall buyback via `payOrAccrue` → deferred-pay receivable posted on delivery and collected at payment day → buyer-default haircut when a real marker exists. Terminal scoring reads the same ledger.
- **Engine mutation.** `market-system.ts#createMarketSystem` advances contracts each phase; `finance-system.ts#createFinanceSystem` runs the Night finance order including `covenantsNight`; `tick.ts#runTick` assembles systems and calls `assertStateInvariants`.
- **Scheduler / Night caller.** No work orders bind contract delivery; all settlements are system passes. `season/attempt.ts#terminalSettlementPosting` posts forced-liquidation payouts only on the forced basis.
- **Persisted state / invariants.** `state.market.contracts`, `state.ledger`, `state.finance.cashCents`, `state.reputation`, `state.extendedSystems.marketSalePaths`, `state.scheduled`, `state.notices`. `invariants.ts:1752-1854`, `invariants-standing-reload.ts#assertStandingReloadRoundTrip`, `ledger.ts#assertLedgerBalanced`, `scoring.ts#assertNavBreakdownReconciles`.
- **Observation / alert.** `get_observation` deadlines and notices; the `contracts` observation slice (FWD-2026-04); `get_upcoming_obligations` payable wall.
- **Ledger / NAV settlement.** Every money movement is a balanced posting; `computeNav` includes `cash` and `receivables` (par), `deferredSaleClawbackCents` discounts deferred receivables at terminal settlement, liens change recovery priority via `fsa.ts#insolvencyRecovery` without double-counting NAV.
- **Economics.** No profitability figure is claimed. The prompt's instruction that generic reference profitability or one seed cannot establish entity profitability is honored; `scoreEventResponse` is not treated as a payout. `CHANGELOG.md` and `docs/reference/**` are committed artifacts (dated evidence), not proof of current runtime behavior.

## Technical support vs economics

| Axis | Result | Basis |
|---|---|---|
| Technical support | **Partially functional** | signing, pricing, delivery/default posting, receivable/NAV and invariants are live; cancel/force-majeure recovery dead; capacity gate forgeable; default misattributed; observation slice misleading. |
| Economic viability | **Not verifiable** | no authorized fixed-seed dispatcher probe, no test run, no model provider; source cannot demonstrate a profitable 365-day forward-contract season. |

## Findings and resolutions

- FWD-2026-01 (Critical), FWD-2026-03 (High), FWD-2026-04 (Medium) bound repeatability: a season that exercises cancel or force-majeure cannot commit those states; a partial deferred delivery misattributes the default; observation misreports receipts.
- Resolved since prior audit: FWD-D (buyback cash gate) via `payOrAccrue`; FWD-03 cross-year deadlines via `namedDeadlines`/`daysUntilYearDay`; FWD-01/FWD-02 readout caveats not reproduced.
- Not re-reported: prior FWD-C count-based ids are retained as FWD-2026-09 (Low) with the precise fix.
