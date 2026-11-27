# Futures-curve farmer — agentic readiness audit (v2)

**Verdict: Partially ready.** The named v1 seam is fixed: `buy_futures` prices entries from an expiry-aware term structure (`futuresQuoteCents`), and marks converge to spot on expiry. **The single most important gap is that this curve is not observable or tradable as a curve** — no read tool exposes `futuresQuoteCents` before committing margin, `get_market_offers` still prints one flat 4.5% forward number, and there is no futures roll tool — so an agent cannot compare near vs deferred contracts or realize carry.

**Lens:** an expiry-dependent futures price and a realizable term structure/carry; one 365-day, fixed-seed, public-tool-surface season. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/events-markets#Markets and prices]], [[lat.md/validity]], [[lat.md/catalog-domains#Products, markets, and finance]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Opened every section-4 symbol in current source: `buy_futures`, `FuturesPosition`, `CONTRACT_FEE_BANDS`, `futuresSettlementEntries`, plus `futuresQuoteCents`/`futuresMarkPriceCents`, `forwardOfferPriceCents`, `contractRollOutcome`, `buildObservation`, fallbacks; traced all callers, registration, settlement and the committed artifact.
- One fixed-seed `--seed 1` probe was attempted; all bun binaries failed with `EIO reading ...` / `Input/output error` / missing paths. Source reads intermittently raised EIO and were retried. No probe result was fabricated; evidence is source-verified plus `docs/reference/scripted-year-baseline.json`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Expiries and marks are observable after entry; no pre-trade curve read tool. |
| 2. Entry price | [stage-2-entry-price.md](stage-2-entry-price.md) | `buy_futures` uses an expiry-aware quote (v1 seam fixed), not spot. |
| 3. Position fields | [stage-3-position-fields.md](stage-3-position-fields.md) | `FuturesPosition` stores an expiry that MTM, close and expiry settlement now read. |
| 4. Deferred quote | [stage-4-deferred-quote.md](stage-4-deferred-quote.md) | A bounded seasonal/carry term structure exists in pricing but is not exposed to the agent. |
| 5. Fee bands | [stage-5-fee-bands.md](stage-5-fee-bands.md) | `CONTRACT_FEE_BANDS` still excludes futures; no expiry-aware fee reaches cash. |
| 6. Roll/carry | [stage-6-roll-carry.md](stage-6-roll-carry.md) | No futures roll tool; the only roll is forward-family with a caller-set fee. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Entry/mark prices are engine-derived; sale fallback schema still advertises a rejected price. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | One futures scenario exists but tests a single expiry, no spread/carry counterfactual. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 ranked, including verified mechanics and the EIO probe limitation. |

## Cross-cutting facts

- `futuresQuoteCents` (`src/farmbench/engine/markets.ts:450-488`) scales spot by the expiry/current seasonal-factor ratio and a daily carry of `FUTURES_CARRY_BPS_PER_DAY = 0.6` bps (`:81-82`). `futuresMarkPriceCents` (`:494-518`) blends the quote toward spot over `FUTURES_CONVERGENCE_DAYS = 120` (`:84-85`) and equals spot on expiry.
- `buy_futures` calls the term-structure quoter with the parsed `deliveryDay` (`src/farmbench/tools/registry/markets.ts:690-714`) and returns `quoteSource:'engine-term-structure'` plus spot (`:800-809`). `close_position` marks with `futuresMarkPriceCents` (`:838-845`); `markFuturesToMarket`/`settleExpiredFutures` do the same (`src/farmbench/engine/market-system.ts:1035-1040,1081-1085`).
- `futuresQuoteCents` has only two production callers (`markets.ts:508`, `registry/markets.ts:707`) — **no tool exposes it pre-trade**. `get_market_offers` returns `forwardPriceCents = forwardOfferPriceCents(spot)` (`src/farmbench/tools/registry/observe.ts:1354`), a flat `(10_000 + FORWARD_PREMIUM_BPS)/10_000` markup (`src/farmbench/engine/marketing-contracts.ts:341-354`).
- `CONTRACT_FEE_BANDS` explicitly says "Exchange-traded options and futures are out of scope" (`src/farmbench/engine/calibrated-finance.ts:31-45`); `buy_futures` charges only 8% margin (`src/farmbench/tools/registry/markets.ts:735-739`), and `futuresSettlementEntries` has no fee/expiry argument (`src/farmbench/engine/market-system.ts:780-822`).
- No `roll_futures` or `get_futures_curve` tool exists (retry-verified). The only roll path is `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1272`), called by `src/farmbench/tools/registry/advanced-systems.ts:932-938` with a caller-supplied `feeCentsPerUnit` (`:931`).
- Observation shows positions/expiry/mark and reserves `hedge_futures` as a persona-critical opportunity (`src/farmbench/engine/observe.ts:13-29`, `src/farmbench/engine/observe-views.ts:379-426`). [[lat.md/tool-catalog#Observation and memory]]
- Artifact: `docs/reference/scripted-year-baseline.json:95-124` records `futures_options_settlement` with one `deliveryDay:200` position, balanced ledger and 3,572¢ cash flow; driver steps at `src/farmbench/runner/scripted.ts:1038-1055`. [[lat.md/validity-evidence#Baselines]]
