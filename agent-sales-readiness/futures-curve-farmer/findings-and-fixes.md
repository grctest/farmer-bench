# Findings and fixes — futures-curve farmer

Severity-ranked findings from a source-verified audit of the curve-based futures sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the suspected seam is confirmed. One fixed-seed `--seed 1` dispatcher probe was attempted and, unlike the brief's documented `EIO reading ...` failure, actually ran — its honest result and limits are recorded in F-11. No live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `buy_futures` prices every entry at current spot; `deliveryDay`/expiry never affects price. | 2, 6 |
| F-02 | **Critical** | No term structure exists: one spot scalar per crop; forward offer is spot × 1.045 for every delivery day. | 1, 4, 6, 8 |
| F-03 | **High** | `FuturesPosition.expiryDay` is stored but read by no pricing, settlement, deadline or invariant code; no expiry convergence. | 3, 6 |
| F-04 | **High** | No futures roll tool; the only `contractRollOutcome` roll is forward-family and takes a caller-supplied fee. | 6 |
| F-05 | Medium-High | `CONTRACT_FEE_BANDS` excludes exchange-traded futures; no expiry-aware fee reaches cash. | 5 |
| F-06 | Medium | Three documented band helpers (`htaLock`, `basisLock`, `deferredPayStorage`) have no production caller. | 5 |
| F-07 | Medium | Futures positions and expiries absent from `buildObservation`; `hedge_futures` crowded out of the 8-item opportunity slice. | 1 |
| F-08 | Low | Futures positions have no invariant validation and length-based ids can collide after a close. | 3, 8 |
| F-09 | **High** | No curve/carry can reach cash, receivables, NAV or buyer standing; no futures driver; all reference seeds unprofitable. | 8 |
| F-10 | Info (works) | Margin posting, balanced P&L settlement, nightly liquidation, and engine-quote-only pricing are real and correctly wired. | 2, 7, 8 |
| F-11 | Info | Probe attempt and runtime-evidence limitation: `EIO` did not reproduce; one `--seed 1` probe ran; artifact cited with its `allFields` caveat. | 8 |

---

## F-01 — Critical — every futures entry is priced at spot regardless of expiry

- **Evidence:** `buy_futures` (`src/farmbench/tools/registry/markets.ts:1183`) computes `entryPrice = marketPrice(market, marketCrop)` at `:1194`; `marketPrice` (`src/farmbench/engine/markets.ts:325-327`) is `state.pricesCents[marketCrop(crop)] ?? 0`. `deliveryDay` is parsed at `registry/markets.ts:1227-1238` and written as `expiryDay` at `:1243-1247`, but never used to price. `entryPriceCents` is stored at `:1250` and `notionalCents = quantityBu * entryPrice` at `:1215`. [[lat.md/events-markets#Contracts and futures]]
- **Effect:** a near and a deferred contract on the same crop at the same moment get the identical entry price. The tool's own claim that `side=short locks today's price for future delivery` (`:1187-1188`) is false, because exit is marked at spot too (`:1313-1314`). The persona's curve edge is inert.
- **Fix:** add `futuresQuote(market, crop, deliveryDay, expiryYearIndex)` to `markets.ts`, derived from the seeded `markets` stream, and call it from `buy_futures` with the parsed `deliveryDay`; reject deliveries not on the published quote ladder and return `priceSource`/`quoteCents` in the result.

## F-02 — Critical — no term structure or carry calculation exists

- **Evidence:** `marketPrice` (`markets.ts:325-327`) has no day parameter; `seasonalMarketFactor` (`:226-250`) only shapes the single spot path in `stepMarketPrices` (`:253-322`). `get_market_offers` exposes `forwardPriceCents = forwardOfferPriceCents(spotPriceCents)` (`src/farmbench/tools/registry/observe.ts:1351`), where `forwardOfferPriceCents = round(spot × (10 000 + 450)/10 000)` (`src/farmbench/engine/marketing-contracts.ts:38,153-166`) — flat 4.5%, no delivery-day input. A repo-wide search for `contango`, `backwardation`, `term structure`, `carry trade`, `roll yield` in `src/` returns no market code. [[lat.md/events-markets#Markets and prices]]
- **Effect:** the agent cannot read, compare or trade a curve; "deferred" quotes are the same markup for every expiry, and any P&L difference across days is plain directional spot movement.
- **Fix:** add `futuresQuotesByExpiry(market, crop, deliveryDays)` and publish a `futuresCurve` array from `get_market_offers` plus a `get_futures_curve` tool; add a metamorphic test that two expiries quote differently on seed 1. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-03 — High — expiry is write-only; no convergence or delivery

- **Evidence:** `FuturesPosition.expiryDay`/`expiryYearIndex` (`markets.ts:36-37`) are written only at `registry/markets.ts:1243-1247`. No reader exists in `close_position` (marks at spot, `:1313-1314`), `enforceFuturesMaintenance` (`src/farmbench/engine/market-system.ts:766-768`), `buildObservation` deadlines (`observe.ts:1711-1737`, contracts only), or `assertStateInvariants` (`state/invariants.ts:1051-1155`, contracts only).
- **Effect:** positions never settle or deliver at expiry, never converge to an expiry price, and never surface an expiry deadline; the agent cannot distinguish near from deferred after entry.
- **Fix:** add `futuresMarkPrice(market, position, clock)` using the expiry ladder, call it from both mark sites, add an expiry-settlement branch to `createMarketSystem`'s night path (`market-system.ts:185-188`), and push `futures:expiry:<id>` deadlines in `buildObservation`.

## F-04 — High — no futures roll; the only roll is forward-family with a caller-set fee

- **Evidence:** `contractRollOutcome` (`marketing-contracts.ts:968-1004`) is documented as "fill/roll economics on the forward/HTA/basis/min-price rails" and is called only by `advanced-systems.ts:905-912`. That tool sets `newPriceCentsPerUnit = spotPriceCents` (`:885,910`) and reads `feeCentsPerUnit = numberArg(input,'feeCentsPerUnit',0)` (`:904`). No tool accepts both a near and a deferred futures position.
- **Effect:** a manual futures roll (`close_position` + `buy_futures`) marks both legs at the same spot, so same-day roll P&L is zero before costs; the forward roll's new price is spot, not a deferred quote, and a caller can choose a zero fee. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Fix:** add a `roll_futures` tool that prices both legs from the expiry ladder, posts the near leg via `futuresSettlementEntries`, opens the deferred position, and charges an engine-derived futures roll fee; remove `feeCentsPerUnit` from `advanced-systems.ts:904`.

## F-05 — Medium-High — fee bands exclude futures; no expiry-aware fee reaches cash

- **Evidence:** `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) states "exchange-traded options and futures are out of scope; only forward-family contracts are modeled" (`:31-36`). `buy_futures` charges only the 8% margin (`registry/markets.ts:1215-1226,1253-1277`); `futuresSettlementEntries` (`market-system.ts:709-751`) handles only margin and P&L, with no fee or expiry argument. [[lat.md/catalog-domains#Products, markets, and finance]]
- **Effect:** a carried futures position pays no storage/roll cost, so a carry trade cannot be priced correctly and no expiry-aware fee reaches cash.
- **Fix:** add a `FUTURES_ROLL_FEE_CENTS_PER_BU` band with an expiry component, charge it in `roll_futures`/`close_position` as a `marketing`-debit / `cash`-credit posting, and echo `feeCents` in the result.

## F-06 — Medium — three documented fee helpers are test-only

- **Evidence:** `htaLockFeeCentsPerBu` (`calibrated-finance.ts:48-53`), `basisLockFeeCentsPerBu` (`:72-77`) and `deferredPayStorageFeeCents` (`:96-109`) have no `src/` caller; their only references are `tests/unit/engine/calibrated-finance.test.ts:6,15,25,57-64`. By contrast `htaRollFeeCentsPerBu`, `htaShortfallCancellationFeeCentsPerBu`, the min-price helpers and `deferredPayStorageFeeCents`' siblings do have live callers (`marketing-contracts.ts:4,342-343,1039`). [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** the docs present these bands as live mechanics, but a published helper with no production caller is dead code; agents cannot rely on an HTA lock fee, basis lock fee or deferred-pay storage charge actually being applied.
- **Fix:** wire each helper into its corresponding handler in `marketing-contracts.ts`, or remove it from the public API and docs if it is intentionally calibration-only.

## F-07 — Medium — no futures observation or survivable opportunity signal

- **Evidence:** `buildObservation` (`observe.ts#buildObservation:667`) has no futures field; its deadline loop covers `state.market?.contracts` only (`:1711-1737`). `hedge_futures` (`src/farmbench/engine/profit-opportunities.ts:272-275`) is ranked 5 unless `coopActive` (`:497-502`), while `buildObservation` keeps only `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:45,1215-1222`). `get_profit_levers` (`profit-levers.ts:13-43`) does expose it, but only to an agent that knows to call it. [[lat.md/tool-catalog#Observation and memory]]
- **Effect:** the agent cannot see open positions, expiries or a curve alert in `get_observation`, and the futures lever is crowded out of the default observation slice on a plain crop farm.
- **Fix:** add an `openFutures` view and `futures:expiry:<id>` deadlines to `buildObservation`; raise `hedge_futures` relevance when a market exists; add a `get_futures_curve` read tool.

## F-08 — Low — futures positions unvalidated; ids can collide

- **Evidence:** `assertStateInvariants` validates `market.contracts` in detail (`state/invariants.ts:1051-1155`) but has no `market.positions` loop. Position ids are built from `positions.length + 1` (`registry/markets.ts:1239`); after closing a middle position, reopening on the same day can regenerate an id that duplicates a surviving one, which `close_position`'s `findIndex` (`:1303-1305`) and liquidation notices (`:801`) cannot disambiguate.
- **Effect:** invalid expiry/quantity/side pass the invariant gate, and duplicate ids can cause the wrong position to be closed or liquidated.
- **Fix:** add a positions validation loop (unique ids, 1..365 expiry, positive quantity, valid side) and replace length-based ids with a monotonic counter on `MarketState`.

## F-09 — High — no curve value reaches settlement; no futures driver; all seeds unprofitable

- **Evidence:** `futuresSettlementEntries` takes only `(marginCents, pnlCents)` (`market-system.ts:709-712`); NAV buckets (`src/farmbench/engine/scoring.ts:205-238`, `scoreFarmRun:436`) have no futures/margin entry, though `margin` is a ledger asset (`ledger.ts:57`). The scripted driver calls `sell_spot` (`src/farmbench/runner/scripted.ts:590`) and never `buy_futures`; `docs/reference/scripted-year-baseline.json:16-44` records profit cents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`. [[lat.md/validity-evidence#Baselines]]
- **Effect:** even a correct curve implementation could not be observed in the published artifact, margin is scored as a pure cash loss, and no fixed-seed year clears a profitability floor.
- **Fix:** add a `futures`/`margin` NAV bucket, publish a seeded `futures_curve_year` driver with a spread-net-of-fees score band, and regenerate the reference artifact once calibration supports a profitability floor. [[lat.md/agent-readiness#Sales and valuation prompts]]

## F-10 — Info (works) — real ledger settlement and engine-quote-only pricing

- **Evidence:** `buy_futures` debits `margin` / credits `cash` and rewrites `cashCents` from the ledger (`registry/markets.ts:1253-1277`); `close_position` posts balanced P&L via `futuresSettlementEntries` and removes the position (`:1321-1354`); `enforceFuturesMaintenance` is wired into the nightly market system (`market-system.ts:758-812,184-188` via `systems.ts:176`). Pricing is engine-derived: `buy_futures` parses no price argument and uses `marketPrice` (`:1194`); the fallback schema (`input-schema-fallbacks.json tools.buy_futures`) exposes no price key. Grain sale paths reject caller marks (`market-sale-paths.ts:101-119`; `market-system.ts:819-833`). [[lat.md/events-markets#Contracts and futures]]
- **Effect:** the futures *plumbing* is real state mutation, not notice-only, and caller-supplied curve prices cannot be injected. This is the only fully healthy mechanic in the audited lens — it is simply attached to a spot-only quote.
- **Fix:** none required; preserve these behaviours when adding the curve, and extend the caller-price rejection test to the new `roll_futures` tool.

## F-11 — Info — probe attempt and runtime-evidence limitation (EIO not reproduced)

- **Evidence:** the brief documents `EIO reading .../src/farmbench/core/rng.ts` and intermittent 9p `Input/output error`. One attempt with `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` completed successfully: `ticks: 1460`, `navCents: 18,909,506`, `profitCents: -7,676,494`, `profitable: false`, with NAV buckets holding no futures/margin line. This differs from the committed `docs/reference/scripted-year-baseline.json:16-24` seed-1 numbers (`terminalNavCents: 20,951,406`, `profitCents: -5,634,594`) because the committed artifact is produced with `allFields: true` (`scripts/reference-year-common.ts:38-46`), which the plain CLI probe does not pass.
- **Effect:** no fabricated probe result is used; runtime evidence is limited to one successful probe plus the committed artifact. The probe confirms 1460 ticks and the absence of a futures/NAV curve line, but cannot by itself prove curve behaviour because the driver opens no futures position. The documented `EIO` failure did not reproduce on this single attempt.
- **Fix:** when runtime is reliable, re-run the probe through `scripts/reference-year.ts` (all fields) and add a seeded futures-curve driver probe; keep the artifact-vs-CLI option difference explicit in any published comparison.

---

## Recommended fix order

1. **F-01, F-02** — introduce an expiry-keyed futures quote and use it in `buy_futures`; without a curve the persona has no edge at all.
2. **F-03, F-04** — make expiry drive marks/convergence and add a `roll_futures` tool so near→deferred can realize a spread.
3. **F-05, F-06** — add and charge futures roll/carry fees, and wire or retire the three dead band helpers.
4. **F-07, F-08** — expose positions/expiries/curve in observation and guard positions with invariants and unique ids.
5. **F-09** — add a futures/margin NAV bucket, publish a seeded futures-curve driver and profitability floor, and regenerate `docs/reference/scripted-year-baseline.json`.
6. **F-10, F-11** — preserve the verified ledger/engine-quote mechanics and re-run seeded probes (including the all-fields artifact path) once the mount is reliable.
