# Verification - co-op and price-hedging farmer

## Method

1. Read the non-test Markdown directly under `lat.md/` relevant to this persona (community-welfare, marketing-channels, enterprise-economics, events-markets, finance, finance-night, scoring, catalog-domains, state-model, state-seams, invariants, tool-catalog, tool-plumbing, tools, season-workflows, scheduler, architecture, design-decisions, simulation) plus root `README.md` and `CHANGELOG.md`.
2. Adopted the persona with a fixed record: seed `1`, ruleset `realism_v1`, `standard` opening, 365-day horizon. **No run was executed.**
3. Re-derived reality from current source for every named symbol below and for the persona paths: registry entries and schemas, co-op join/call/default/failure/patronage, forward sign/price/roll/cancel/settle, option and futures open/mark/margin/expiry/liquidation, negotiation open/offer/settle, reputation and collections, scoring/NAV, invariants and dispatcher.
4. Searched for callers of every helper claimed as live (`settleDueForwardContracts`, `patronageNight`, `settleDueCoopCapitalCalls`, `settleOverdueCoopCalls`, `writeDownCoopFailure`, `scheduleEngineCoopCapitalCall`, `settleDueCollections`, `advanceFinancialLifecycles`, `markFuturesToMarket`, `enforceFuturesMaintenance`, `postOptionMarginCalls`, `isRelievedOrCancelledStatus`, `deliveryMissKey`, `coop_unpaid_check_*`) instead of trusting lat.md.
5. Prior audits (`agent-sales-readiness-v2/37-coop-patronage-farmer`, `entity-readiness/finance/coop-capital-call`) were read only after current-source analysis and used as leads.

Operator constraints honored: no tests, no full check chain, no live model provider, no dispatcher probe, no source/test/catalog/config/`lat.md` modification, `plans/` and `deferred/` not read. Consequently **no claim is `runtime-probed`**.

## Evidence labels used

- **source-verified** - read directly in current `src/farmbench` source.
- **committed-artifact** - checked-in JSON/Markdown or catalog data: dated evidence, not proof of current runtime behavior.
- **runtime-probed** - none.
- **historical** - prior audit notes, leads only.

## Symbol verification table (prompt section 4)

| Symbol | Status | What was verified |
|---|---|---|
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | verified | Co-op entries at orders 36-36.35 (`get_coop_equity`, `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`, `pay_coop_call`); obligation wall includes co-op calls; no duplicate names. |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | verified | `sign_marketing_contract` (37), `price_hta` (38), `buy_futures` (63), `close_position` (64), `deposit_futures_margin` (64.5); processor payout uses the standing resolver. |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | verified | Single array at line 3077 containing negotiation, option, roll/cancel/claim tools; no duplicate registration with markets/finance; one entry excluded from `TOOL_REGISTRY` (`get_delegation_status`). |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | verified | Built from all groups, sorted; `TOOL_BY_NAME` is frozen and throws on duplicates; `availableToolsForState` filters by phase/predicate/prerequisite and the livestock/external-labor sets. |
| `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT` | verified | 0.5; `patronageSplitCents` rounds cash and gives equity the remainder. |
| `src/farmbench/engine/coop.ts#coopEquityValueCents` | verified | `max(0, round(equity x (1 - haircut)))`, default 15%; the single NAV pricer. |
| `src/farmbench/engine/coop.ts#capitalCallCents` | verified | `round(equity x callPct)` with finite/non-negative guards; 10% authority. |
| `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` | verified | Pays a due call cash->equity, or shifts +7 days and increments a persisted deferral count; re-reads the co-op record each iteration. |
| `src/farmbench/engine/coop-system.ts#writeDownCoopFailure` | verified | Clears the whole `coop_equity` ledger asset, zeroes state equity/shares, stamps `failedYearIndex`, docks 15 standing; once-keyed. Reads an unwritten `coop_unpaid_check_*` key (CH-12). |
| `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | verified | Day-365-only; 50/50 split; once keys; stamps `lastPatronageYearIndex` even at zero; called by the composer before the tax audit on the final night. |
| `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS` | verified | 450 bps, applied by `forwardOfferPriceCents` to the engine spot. |
| `src/farmbench/engine/marketing-contracts.ts#signForwardContract` | verified | Engine spot required, slot/date/type validation, floor/basis clamped to published bands, `ignoredArgs` reported, contract persisted; no quantity reservation (CH-17); caller capacity (CH-07 note). |
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | verified | Live every phase from `createMarketSystem`; matches crop+unit, applies reservations/liens/moisture/shrink/drying, calls `sellSpotLot`, books shortfall and deferred receivables. Persisted `deliveredQuantity` override breaks the contract invariant on shrink/excusal (CH-01). |
| `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` | verified | 0.5, with `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` 0; read on the deferred-pay payment day from the `buyer_default:` marker (CH-04). |
| `src/farmbench/engine/marketing-contracts.ts#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` | verified | 15; used in delivery buyback and cancel buyback. |
| `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` | verified | Two-argument catalog floor; five-argument form routes to `quoteOptionPremiumCents` (intrinsic + sqrt time, floored, standing-scaled); caller marks never enter. |
| `src/farmbench/engine/options.ts#optionIntrinsicValueCents` | verified | Signed by side, non-negative spread, rounded. |
| `src/farmbench/engine/options.ts#optionTimeValueCents` | verified | sqrt(remaining/total) x premium x quantity x volatility, signed by side, non-negative. |
| `src/farmbench/engine/options.ts#shouldExerciseOption` | verified | Long only; call when underlying > strike, put when underlying < strike. |
| `src/farmbench/engine/options.ts#settleOptionPosition` | verified | Cash and realized are signed; no second premium at expiry; short early close handled by the tool gate; margin zeroed on settlement. |
| `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` | verified | 0.08; maintenance 0.06; carry 0.6 bps/day; `FUTURES_CONVERGENCE_DAYS` is a compatibility constant. |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | verified | Balanced margin release/P&L posting; loss beyond margin credits `accounts_payable`; used by close, expiry, forced liquidation and roll. |
| `src/farmbench/engine/negotiation.ts#createNegotiationSession` | verified | Persists fair price, run seed, hidden reservation, relationship factor, expiry and max rounds; validates dates. |
| `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` | verified | Seeded from seed/session/day/subject/fair price/relationship; hidden from public sessions. |
| `src/farmbench/engine/negotiation.ts#counterQuoteForRound` | verified | Opening quote plus concession progress toward the reservation; jitter is seeded. |
| `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` | verified | Round cap, expiry, acceptance threshold, counter path, bounded relationship gain; returns INVALID/REFUSED/EXPIRED/COUNTERED/ACCEPTED. |
| `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` | verified | 0.5x-2x of a positive engine mark; used by settlement before any sale. |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | verified | Same as above; negotiation/options are not shadowed by duplicate entries. |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | verified | `0.95 + score/1000`, neutral 50 = 1.0, clamped. |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | verified | `0.9 + score/500`, neutral 50 = 1.0. |
| `src/farmbench/engine/reputation.ts#recordSaleReputation` | verified | +1 (+2 at >= 50,000c) through `adjustReputation`. |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | verified | -25/-30 with reason containing "default" (increments defaults); called on the buyer by the seller-shortfall path (CH-04). |
| `src/farmbench/engine/market-system.ts#createMarketSystem` | verified | The live Night caller of forward settlement, futures marks/expiry/liquidation, option marks and margin calls; evening close steps prices. |
| `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | verified | Night lifecycle: option exercise/expiry with margin release, negotiation expiry, ecosystem, auctions; called by `financialLifecyclesNight` in the finance composer. |
| `src/farmbench/engine/observe.ts#buildObservation` | verified | Projects the co-op slice (only when a co-op exists), market report, advice, positions-related views; every projection is labelled with its basis. |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | verified | Scores both bases; holding via `computeNav` (co-op at 85%, margin at par, no derivative mark), forced via haircuts (co-op factor 1). |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | verified | Hub runs `assertMarket` (contract status/arithmetic), `assertCoopState` (ledger/equity parity, patronage guards, default/payable markers), `assertAdvancedSystemsState` (negotiation/options) on every validated tick. |
| `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | verified | Bounds negotiation sessions/offers and option positions (ids unique, dates ordered, statuses, margin), plus run config and ecosystem; no futures-position check. |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | verified | Generated per-tool key table fed to `fallbackArgKeysFor`; missing `price_hta.signalRef` and `roll_forward_contract.deliveryDay` (CH-08). |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | verified | Round budget, call-id length, JSON/size guards, three-strike lock, phase/clock gates, external-labor/dry-run, undefined rejection, owner-injury, prerequisite domains, bankruptcy, closed-schema validation, handler call, invariant + catalog-reference gate, idempotency, end_phase/end_day/advance_one_day transitions, sleep clamping. |

Current-implementation-note symbols: `market-system.ts#depositFuturesMargin` verified (cures only when equity reaches the standing-aware floor, clears the deadline only when cured); `#FUTURES_MARGIN_CURE_DAYS` verified (3, with the enabling tool `deposit_futures_margin`); `reputation.ts#regulatorStandingView` verified (read-only score/band/filings/open violations/next tool).

Prompt note re-check: F21-01 (roll fee override) and F21-02 (cancellation fee override) are resolved in current source (`contractRollOutcome`/`contractCancelOutcome` fall back to the catalog fee and set `ignoredFeeOverride` for out-of-band values). F21-03 is still open and is re-reported as CH-09.

## Evidence inventory

**lat.md read:** community-welfare, marketing-channels, enterprise-economics, events-markets, finance, finance-night, scoring, catalog-domains, state-model, state-seams, invariants, tool-catalog, tool-plumbing, tools, season-workflows, scheduler, architecture, design-decisions, simulation (plus README.md and CHANGELOG.md).

**Source read (direct):** `engine/coop.ts`; `engine/coop-system.ts` (1-739); `engine/finance/transfers-night.ts` (patronage); `engine/finance/lending-night.ts` (sweeps and covenants); `engine/finance-system.ts`; `engine/marketing-contracts.ts` (full); `engine/options.ts` (full); `engine/negotiation.ts` (full); `engine/reputation.ts`; `engine/buyer-standing.ts`; `engine/markets.ts` (pricing, futures quote/mark, `sellSpotLot`, constants); `engine/market-system.ts` (system order, delivery misses, futures settlement/marks/liquidation, option marks/margin calls, margin deposit); `engine/financial-lifecycle.ts`; `engine/scoring.ts` (NAV buckets, haircuts, terminal payout); `engine/observe.ts` (co-op slice, observation tail); `engine/market-rhythm.ts`; `engine/profit-opportunities.ts`; `engine/state/invariants.ts` (hub, unique ids, market, co-op); `engine/state/invariants-advanced-systems.ts`; `engine/state/invariants-extra.ts` (scheduled items, market/flower seams); `engine/tick.ts`; `engine/facade.ts` (tick validation); `engine/calibrated-finance.ts`; `engine/marketing-plan.ts` (excused terms); `engine/info-state.ts`; `engine/community.ts` (co-op delivery, neighbour sale block, standing hint); `tools/registry.ts`; `tools/registry/finance.ts` (co-op block, obligations); `tools/registry/markets.ts` (contracts/futures/close); `tools/registry/advanced-systems.ts` (negotiation/options/roll/cancel/claim); `tools/registry/advanced-systems-negotiation.ts`; `tools/registry/community.ts` (deliver_to_coop, reputation); `tools/registry/market-channels.ts` (appeal); `tools/registry/logistics.ts` (delivery, capacity, co-op distance); `tools/registry/foundation.ts` (shared market); `tools/registry/market-rhythm.ts`; `tools/registry/quotes.ts` (futures/contract reads); `tools/input-schema-fallbacks.ts`; `tools/tool-codes.ts`; `runner/dispatcher.ts` (guards, commit, phase advance).

**Committed artifacts:** `docs/reference/scripted-year-baseline.json` (standard, seed set 1-3, scenario seed 1, 365 days; opening NAV 35,110,638c; all three attempts unprofitable; zero harvested crop lots; 120 lens rows, including the identical hedging rows behind CH-22), `src/farmbench/catalog/data/options/contracts.json`, `src/farmbench/catalog/data/negotiation/profiles.json`, `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/catalog/data/grain-handling/receiving.json`.

## What was not verified

- **No execution:** no `bun test`, no full check chain, no dispatcher probe, no model provider, no reference-year regeneration. Every success path and every invariant failure (CH-01, CH-02) is source-derived, not runtime-captured.
- **One opening, one seed:** `standard` opening, seed 1 recorded; no other seed, scenario family, difficulty tier or observability level.
- **Persona economics:** no co-op/hedging 365-day run exists; profitability is unknown and unclaimed.
- **Market-path depth:** `sellSpotLot`, limit orders and specialty/direct channels were read only where forwards, co-op or negotiation call them.
- **Night composer:** the co-op and market passes were verified in context, not every one of the 20+ finance passes.
- **Prior archive:** the historical reports read were the two named above; older F21-series documents were not available, so F21-01/F21-02 were re-derived from current source. A prior v6 report for this persona exists in git HEAD (seed 21) but was absent from the working tree; it was not consulted during the audit and is superseded by this one.

## Verdict basis

- Technical support is **Partially functional**: the surface is real and largely wired, but CH-01 (Critical), CH-02/CH-03/CH-04 (High) and the Medium cluster break or misprice core persona paths.
- Economic result is **Not established**: no persona run, no second cycle, and the committed generic artifact is unprofitable with zero harvested lots; CH-03 and CH-06 would have to be fixed before any hedge result could be trusted.
