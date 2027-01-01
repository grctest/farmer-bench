# Verification

Re-verification pass on 2026-12-28 against the current `src/` and `lat.md/` tree.
All checks below are **source-verified** only. No runtime probe, `bun test`, or
live model provider was run. No committed artifact was used to assert current
behaviour.

## Audit header

- Seed: `1` (intended; not executed)
- Ruleset: `realism_v1`
- Opening scenario: `standard`
- Horizon: 365 crop days

## Method

1. Read the required design docs: all non-test Markdown directly under `lat.md/`
   plus root `README.md` and `CHANGELOG.md`.
2. Read the split registry owners (`registry/finance.ts`, `registry/markets.ts`,
   `registry/advanced-systems.ts`, `registry/community.ts`, `registry.ts`).
3. Followed `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
   `invokeTool` → handler → engine mutation → Night caller → observation →
   ledger/NAV → invariants.
4. Checked live Night callers and `state` persistence for every named helper.
5. Did not alter `src/`, `tests/`, catalogs, config or `lat.md/`.

## Source symbol anchor verification

| Anchor | File | Symbol present | Exported | Live occurrence chain |
|---|---|---|---|---|
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | yes | registry aggregation |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | registry aggregation |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | yes | yes | yes | registry aggregation |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | provider/phase validation, exporting |
| `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT` | yes | yes | yes | `transfers-night.ts#patronageNight` |
| `src/farmbench/engine/coop.ts#coopEquityValueCents` | yes | yes | yes | `scoring.ts` coop NAV, `get_coop_equity` |
| `src/farmbench/engine/coop.ts#capitalCallCents` | yes | yes | yes | `coop-system.ts`, `coop.ts` |
| `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` | yes | yes | yes | `finance/lending-night.ts#settlementSweepsNight` |
| `src/farmbench/engine/coop-system.ts#writeDownCoopFailure` | yes | yes | yes | `finance/lending-night.ts#settlementSweepsNight` |
| `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | yes | yes | yes | `finance-system.ts#createFinanceSystem` (day 365) |
| `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS` | yes | yes | yes | `forwardOfferPriceCents` |
| `src/farmbench/engine/marketing-contracts.ts#signForwardContract` | yes | yes | yes | `sign_marketing_contract` |
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | yes | yes | yes | `market-system.ts#createMarketSystem` |
| `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` | yes | yes | yes | deferred-pay default branch |
| `src/farmbench/engine/marketing-contracts.ts#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` | yes | yes | yes | shortfall + cancel outcome |
| `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` | yes | yes | yes | `openOptionPosition`, `optionPremiumTotalCents` |
| `src/farmbench/engine/options.ts#optionIntrinsicValueCents` | yes | yes | yes | `optionMarkValueCents`, settle |
| `src/farmbench/engine/options.ts#optionTimeValueCents` | yes | yes | yes | `optionMarkValueCents`, quote |
| `src/farmbench/engine/options.ts#shouldExerciseOption` | yes | yes | yes | `settleOptionPosition` |
| `src/farmbench/engine/options.ts#settleOptionPosition` | yes | yes | yes | `settle_option`, lifecycle |
| `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` | yes | yes | yes | `buy_futures`, roll, market system |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | yes | yes | yes | close, expiry, forced liquidation, roll |
| `src/farmbench/engine/negotiation.ts#createNegotiationSession` | yes | yes | yes | `open_negotiation` |
| `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` | yes | yes | yes | session create / `submitNegotiationOffer` |
| `src/farmbench/engine/negotiation.ts#counterQuoteForRound` | yes | yes | yes | `submitNegotiationOffer` |
| `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` | yes | yes | yes | `make_negotiation_offer` |
| `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` | yes | yes | yes | `settle_negotiated_sale` |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | `buyer-standing.ts#getBuyerStanding` |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | `buyer-standing.ts#getBuyerStanding` |
| `src/farmbench/engine/reputation.ts#recordSaleReputation` | yes | yes | yes | `buyer-standing.ts#recordBuyerSale` |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes | yes | buyer default branch, `credit.ts#recordLoanDefaultConsequences` |
| `src/farmbench/engine/market-system.ts#createMarketSystem` | yes | yes | yes | `engine/systems.ts` standard system set |
| `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | yes | yes | yes | `finance/lifecycle-night.ts#financialLifecyclesNight` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher observation |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | attempt score |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | dispatcher, tick, facade |
| `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | yes | yes | yes | `assertStateInvariants` hub |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | schema generation + validation surface |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | session dispatch |
| `src/farmbench/engine/market-system.ts#depositFuturesMargin` | yes | yes | yes | `deposit_futures_margin` |
| `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS` | yes | yes | yes | maintenance enforcement, invariants |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | observation slice |

All 42 anchors resolve; 0 missing; 0 unexported.

## Tool registration parity (this persona)

Every prompt-named tool resolves to exactly one `TOOL_REGISTRY` entry (no
duplicates; `TOOL_BY_NAME` asserts uniqueness at construction):

| Tool | Owning registry | Phase | Read-only | Provider-visible |
|---|---|---|---|---|
| `get_coop_equity` | `registry/finance.ts` | `*` | yes | yes |
| `join_coop` | `registry/finance.ts` | `M/A/E` | no | yes |
| `coop_capital_call` | `registry/finance.ts` | `M/A/E` | no | yes |
| `schedule_coop_capital_call` | `registry/finance.ts` | `M/A/E` | no | yes |
| `record_coop_failure` | `registry/finance.ts` | `M/A/E` | no | yes |
| `leave_coop` | `registry/finance.ts` | `M/A/E` | no | yes |
| `pay_coop_call` | `registry/finance.ts` | `M/A/E` | no | yes |
| `get_coop_status` | `registry/observe.ts` | `*` | yes | yes |
| `deliver_to_coop` | `registry/community.ts` | `M/A/E` | no | yes |
| `sign_marketing_contract` | `registry/markets.ts` | `M/A/E` | no | yes |
| `price_hta` | `registry/markets.ts` | `M/A/E` | no | yes |
| `roll_forward_contract` | `registry/advanced-systems.ts` | `*` | no | yes (schema defect H-01) |
| `cancel_forward_contract` | `registry/advanced-systems.ts` | `*` | no | yes |
| `claim_force_majeure` | `registry/advanced-systems.ts` | `*` | no | yes |
| `open_option` | `registry/advanced-systems.ts` | `*` | no | yes |
| `settle_option` | `registry/advanced-systems.ts` | `*` | no | yes |
| `buy_futures` | `registry/markets.ts` | `M/A/E` | no | yes |
| `close_position` | `registry/markets.ts` | `M/A/E` | no | yes |
| `roll_futures` | `registry/advanced-systems.ts` | `*` | no | yes |
| `deposit_futures_margin` | `registry/markets.ts` | `*` | no | yes |
| `open_negotiation` | `registry/advanced-systems.ts` | `*` | no | yes |
| `make_negotiation_offer` | `registry/advanced-systems.ts` | `*` | no | yes |
| `get_negotiation_status` | `registry/advanced-systems.ts` | `*` | yes | yes |
| `settle_negotiated_sale` | `registry/advanced-systems.ts` | `*` | no | yes |
| `withdraw_negotiation` | `registry/advanced-systems.ts` | `M/A/E` | no | yes |
| `reopen_negotiation` | `registry/leases.ts` | `M/A/E` | no | yes |
| `get_reputation` | `registry/community.ts` | `*` | yes | yes (schema defect M-01) |
| `get_shared_market` | `registry/foundation.ts` | `*` | yes | yes |
| `manage_markets` | `registry/market-rhythm.ts` | `M/A/E` | no | yes |
| `get_options` | `registry/advanced-systems.ts` | `*` | yes | yes |
| `get_profit_levers` | `registry/profit-levers.ts` | `*` | yes | yes |
| `get_contract_terms` | `registry/quotes.ts` | `*` | yes | yes |
| `get_contract_settlement` | `registry/quotes.ts` | `*` | yes | yes |

No `placeholder: true` or `agentSafe: false` entries were found in the registry.

## lat.md references

All 15 prompt-named `lat.md` documents resolve: `community-welfare.md`,
`marketing-channels.md`, `enterprise-economics.md`, `events-markets.md`,
`finance.md`, `finance-night.md`, `scoring.md`, `catalog-domains.md`,
`state-model.md`, `state-seams.md`, `invariants.md`, `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `season-workflows.md`.

## Catalog facts used (source-verified)

- Options (`catalog/data/options/contracts.json`): 4 contracts, e.g.
  `opt-corn-call-dec` (strike 400–800c, premium 4%, margin 15%, expiry Nov 20);
  `opt-corn-put-dec`; `opt-soybean-call-nov`; `opt-wheat-put-jul`. None is a
  placeholder.
- Negotiation (`catalog/data/negotiation/profiles.json`): 4 profiles with
  `max_rounds` 3–5 and `expiry_days` 3–14, widths 6–12%.
- Market channels (`catalog/data/markets/markets.json`): 9 channels; co-op
  channel `coop_contract` supports morning delivery for 7 crops.
- Market report days: 90 (planting intentions, 90 bps), 190 (crop progress,
  120 bps), 250 (supply/demand, 180 bps), 210 (livestock-on-feed, 140 bps).

## Summary

- Anchors checked: 42 / 42 present, exported, with live occurrences.
- Duplicate tool names: 0 (construction throws on duplicate).
- Placeholder/shadow entries for prompt tools: 0.
- Runtime behaviour probed: none (no operator authorization).
- Defects established by source reading: 1 Critical, 1 High, 3 Medium, 3 Low.

---

## Post-implementation verification (2026-12-30)

All eight findings were re-derived from the current tree, fixed where still
present, and verified with narrow targeted tests and Biome.

### Findings and outcomes

| Finding | Outcome | Regression / evidence |
|---|---|---|
| C-01 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` C-01: relieved contract keeps status `relieved`, posts the reconciliation once, and `assertStateInvariants` stays clean; `tests/unit/sales-tails-contracts.test.ts` updated to the corrected contract |
| H-01 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` H-01: exported schema requires `contractId`, admits `deliveryDay`, dispatcher roll succeeds; `positionId`-only is `VALIDATION_ERROR` |
| M-01 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` M-01: `get_reputation {}` returns the full graph; per-id read works |
| M-02 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` M-02: departed membership cannot settle/schedule/deliver/patronize and `get_coop_status.member` is false |
| M-03 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` M-03: low-standing buyer default triggers haircut, blacklist, and appeal; existing buyer-default test in `tests/unit/v6-contract-derivatives-marketer.test.ts` |
| L-01 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` L-01 and CH-09 in `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts`: quantity-less accepted offer is refused before inventory moves |
| L-02 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` L-02: duplicate caller session id returns `ALREADY_EXISTS` |
| L-03 | Implemented and verified | `tests/unit/v6-coop-hedging-farmer.test.ts` L-03: pre-day-30 rejected; post-default reschedule rejected; updated stale scheduling tests for the day-30 contract |

### Commands run and results

- `bun test tests/unit/v6-coop-hedging-farmer.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/sales-tails-contracts.test.ts` — 3 pass, 0 fail.
- `bun test tests/unit/engine/coop-lease-night.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` — 9 pass, 0 fail.
- `bun test tests/coop-call.test.ts tests/unit/engine/coop-call-default-debt.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/tools/wave-c-coop.test.ts` — 3 pass, 0 fail.
- `bun test tests/unit/engine/enh-lending-desk.test.ts` — 6 pass, 0 fail.
- `bun test tests/unit/runner/observe-status-tools.test.ts tests/sale-lineage.test.ts` — 18 pass, 0 fail.
- `bun test tests/unit/entity-readiness/workers-cooperative-representative.test.ts -t "OB-CR-04 negative"` — 1 pass, 0 fail.
- `bunx biome check` on all touched source and test files — 0 errors (only
  pre-existing warnings/info remain).

No full-suite run, directory-wide sweep, whole-repo type check, build, benchmark
or golden regeneration was executed. No `lat.md` claim was invalidated by these
changes, so `lat.md` was not modified.
