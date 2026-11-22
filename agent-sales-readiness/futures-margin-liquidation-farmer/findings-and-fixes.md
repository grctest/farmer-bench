# Findings and fixes — futures-margin-liquidation farmer

Severity-ranked findings from a source-verified audit of the margin/P&L/liquidation operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`; the intended fixed-seed dispatcher probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary, and no live model provider was used. Profit/evidence findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | No observation or read tool exposes futures positions, margin balance, mark or unrealized P&L. | 1–4 |
| F-02 | **High** | No nightly mark-to-market posting and no pre-liquidation warning; P&L is computed only at close/liquidation. | 4, 5 |
| F-03 | **Medium-High** | The `margin` asset has no NAV bucket, so an open hedge silently depresses NAV by the initial margin. | 6 |
| F-04 | **Medium** | `expiryDay`/`expiryYearIndex` are written but never read; futures never settle at expiry. | 2, 3 |
| F-05 | **Medium** | Position ids derive from array length and can collide; liquidation by id then removes the wrong positions and duplicates notice ids. | 3, 5 |
| F-06 | **Medium** | No committed fixed-seed year exercises futures, has no futures fields, and all seeds are unprofitable with no floor. | 8 |
| F-07 | **Low** | `place_limit_order` is notice-only and no market-price read tool exists, so the agent cannot see the quote it will be charged. | 1, 7 |
| F-08 | **Medium** | Futures never touch buyer standing or receivables; only cash/margin/marketing/other_income/accounts_payable move. | 6 |
| F-09 | **Info (works)** | Initial margin debit, balanced settlement in all P&L regimes, live nightly forced liquidation and caller-price rejection are genuinely implemented and wired. | 3, 5–7 |
| F-10 | **Info** | Fixed-seed runtime probe unreproducible under intermittent EIO; findings are source- and artifact-verified. | all |

---

## F-01 — High — No futures observability

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:667`) has no positions/margin/mark/P&L fields (only `cashCents` at `:1214,:1237`); no `get_futures*` or positions read tool exists in the registry (`src/farmbench/tools/registry/markets.ts:718,744,1611,1640` are the only market-adjacent reads). `MarketState.positions` (`src/farmbench/engine/markets.ts:25`) is written by `buy_futures` (`registry/markets.ts:1280`) but never projected into an observation. [[lat.md/tools#Observations]]
- **Effect:** an agent opens and closes hedges blind. It must retain the `buy_futures` return payload to know the position id; after context compaction or a sleep it cannot list positions, see margin at risk, or verify that the 8% debit landed. Orientation and monitoring stages of the persona are impossible through the public surface.
- **Fix:** add `Observation.futures = { marginBalanceCents, positions: [{id,crop,side,quantityBu,entryPriceCents,markCents,unrealizedPnlCents,equityCents,maintenanceFloorCents,expiry}] }`, populate from `state.market.positions`, `marketPrice` and the ledger `margin` account, and add read-only `get_futures_positions`/`get_market_price` tools with an `enablingTool` hint from `buy_futures`.

## F-02 — High — No nightly mark-to-market posting or early warning

- **Evidence:** `futuresSettlementEntries` (`src/farmbench/engine/market-system.ts:709-751`) has exactly two callers: forced liquidation at `:778` and voluntary close at `registry/markets.ts:1321`. `FuturesPosition` (`markets.ts:33-43`) persists no mark/equity/unrealized field. The only margin notice `MARGIN_LIQUIDATION` is emitted after the position is removed (`market-system.ts:800-806`). [[lat.md/events-markets#Contracts and futures]]
- **Effect:** unrealized P&L is never posted or observable each night, so the agent's "watch MTM P&L" edge is inert; it cannot react to an adverse move before the 4% floor triggers a forced sale, and the liquidation price may come from a price-spike day the agent never saw.
- **Fix:** add a bounded nightly MTM pass in the `createMarketSystem` night branch that stores mark/equity on each position and posts the P&L change through a balanced clearing helper (idempotent with final close), plus a state-derived `MARGIN_CALL_WARNING` observation alert carrying `enablingTool: 'close_position'`.

## F-03 — Medium-High — margin asset missing from NAV

- **Evidence:** `computeNav` takes cash from `state.finance.cashCents` (`src/farmbench/engine/scoring.ts:220,322`) and the asset/bucket list (`:482-500`) has no `margin` entry, although `CHART_OF_ACCOUNTS` defines `margin` as an asset (`src/farmbench/engine/ledger.ts:57`). By contrast `accounts_payable` is counted through `outstandingObligationsCents` (`scoring.ts:597,602`). [[lat.md/scoring#NAV and outcomes]]
- **Effect:** `buy_futures` moves cash into the margin asset and NAV falls by the full deposit while the position is open, so a hedged farm looks worse mid-season and NAV disagrees with `balanceSheetCents`. Final settlement NAV nets out correctly, but the scoring signal for a hedging agent is wrong during the year.
- **Fix:** add a `margin` bucket to `NavBreakdown`/`assembleNav` and `navAssetTotalCents`, sourced from `accountBalanceCents(ledger,'margin')`, and cover it with the NAV reconciliation assertion. Add a test that opening a hedge is NAV-neutral before any P&L.

## F-04 — Medium — futures expiry never settles

- **Evidence:** `expiryDay`/`expiryYearIndex` are assigned only at `src/farmbench/tools/registry/markets.ts:1243-1247` and have no reader anywhere in `src/` or `tests/`; `enforceFuturesMaintenance` (`market-system.ts:758-815`) only checks the maintenance floor, never the date.
- **Effect:** a position can pass its delivery day with no auto-settlement, so the "delivery consequences" promised by [[lat.md/events-markets#Contracts and futures]] do not exist; the `deliveryDay` argument the agent supplies is validated but functionally inert.
- **Fix:** in the night branch, detect `expiryYearIndex/expiryDay <= clock` and close via `futuresSettlementEntries`, emitting a distinct expiry notice; add a seeded test asserting margin return and P&L on the expiry day.

## F-05 — Medium — position-id collision and duplicate liquidation notice

- **Evidence:** `buy_futures` derives ids as `FUT-<year>-<day>-<positions.length+1>` (`src/farmbench/tools/registry/markets.ts:1239`); after a close and reopen on the same day the length-derived suffix repeats. Liquidating by id filters `candidate.id !== position.id` (`market-system.ts:794-796`), which removes every position sharing that id, and the liquidation notice id `NOTICE-MARGIN-${position.id}` (`:801`) is not passed through `uniqueNoticeId` as other nightly notices are (e.g. `:427-431`).
- **Effect:** a routine open→close→open sequence can create two positions with one id; liquidating one also deletes the other, and duplicate notice ids can break downstream notice-index assumptions. Cash settlement for the surviving position is silently skipped.
- **Fix:** allocate ids from a monotonic counter or uuid that survives closes; key removal by array index or a unique internal key; wrap the liquidation notice in `uniqueNoticeId`; add a regression test for same-day reopen + liquidation.

## F-06 — Medium — no fixed-seed futures evidence or profitability floor

- **Evidence:** `src/farmbench/runner/scripted.ts` (819 lines) has no futures references; `docs/reference/scripted-year-baseline.json` records only NAV/profit/hash/harvest fields and `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, with no margin/P&L/liquidation counters. [[lat.md/validity-evidence]]
- **Effect:** no published artifact demonstrates that margin, P&L and liquidation land in cash/NAV over a full season, and no hedging strategy has a scoring band it can reach; the persona's edge is unproven even though the code paths exist.
- **Fix:** add a `futures_hedge_year` driver that exercises open, voluntary close and forced liquidation with engine-derived marks, publish a sibling baseline JSON with margin/P&L/liquidation and NAV deltas, and define a profitability band after external calibration. [[lat.md/validity#Calibration and performance]]

## F-07 — Low — advisory limit-order tool and no quote read tool

- **Evidence:** `place_limit_order` (`src/farmbench/tools/registry/markets.ts:763-788`) records a caller-priced scheduled item and returns `fillSimulated:false, cashEffectCents:0` — no ledger posting and no hedge. No `get_market_price`/`get_futures_quote` tool is registered.
- **Effect:** an agent may mistake `place_limit_order` for real order entry and believe it has hedged, and cannot inspect the engine quote before committing margin; the only price it sees is the `entryPriceCents` echoed after the trade.
- **Fix:** mark `place_limit_order` advisory in its description/result and add a read-only `get_market_price` tool returning `marketPrice(state.market, crop)` with last-close metadata.

## F-08 — Medium — futures never affect buyer standing or receivables

- **Evidence:** the futures paths post only `margin`, `cash`, `marketing`, `other_income` and `accounts_payable` (`registry/markets.ts:1253-1270,1321-1338`; `market-system.ts:709-751,778-790`); there is no call to `getReputationScore`/`reputationPriceMultiplier` (used for counterparty sales at `market-system.ts:815-833`) and no `receivables` entry. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** the persona's expectation that a margined sale changes "buyer standing" or receivables is unmet: a hedge changes cash and NAV only, so any agent strategy predicated on building reputation through hedging has no mechanic to use.
- **Fix:** either document this explicitly in [[lat.md/events-markets#Contracts and futures]] and the tool descriptions, or add a state-derived standing adjustment for margin default/fulfilment if the design intends one.

## F-09 — Info (works) — balanced margin accounting and caller-price rejection are real

- **Evidence:** `FUTURES_INITIAL_MARGIN_RATE` (`markets.ts:46`) drives a real `debit margin / credit cash` posting with `finance.cashCents` resync (`registry/markets.ts:1215-1219,1253-1277`); `futuresSettlementEntries` (`market-system.ts:709-751`) balances debits and credits in profit, partial-loss and excess-loss regimes; `enforceFuturesMaintenance` runs on the live night tick (`market-system.ts:188` via `systems.ts:176` and `tick.ts:29`) and resyncs cash (`:786-790`); entry/exit/liquidation marks all come from `marketPrice` (`registry/markets.ts:1194,1313-1315`; `market-system.ts:766-768`) with no caller price accepted. `postLedgerEntry` rejects unbalanced/invalid postings (`ledger.ts:127,373-391`).
- **Effect:** the prompt's suspected seam — that maintenance enforcement leaves cash or margin unbalanced — does **not** hold; an adverse hedge produces a balanced posting or a bounded `accounts_payable` obligation rather than an unbalanced-ledger crash.
- **Fix:** none required; preserve these paths when fixing F-02/F-03 and add regression tests so future changes do not regress the balance invariants.

## F-10 — Info — runtime probe unreproducible under EIO

- **Evidence:** a single fixed-seed import/dispatcher attempt failed for every available `bun` binary, e.g. `/home/opencode/bun -e 'import … markets.ts'` → `Cannot read directory ".../src/farmbench/engine/ledger.ts": EIO`; bulk source reads also intermittently returned `Input/output error` and were retried. No live model provider was invoked.
- **Effect:** no fresh `--seed 1` observation of a hedged season can be produced here, so no probe result is fabricated; all findings rest on source-verified caller chains plus the committed baseline artifact.
- **Fix:** re-run a fixed-seed dispatcher probe when the filesystem is healthy and reconcile it against F-09's predicted cash/margin/NAV deltas; if it disagrees, open a new finding.

## Recommended fix order

1. **F-01, F-02** — make the hedge observable and post/warn on mark-to-market; without this the persona cannot perform its core loop.
2. **F-03, F-09** — add the NAV margin bucket while preserving the verified balanced-settlement and caller-price-rejection paths; lock them in with tests.
3. **F-05, F-04** — make position ids collision-safe and enforce expiry so liquidation removes and settles exactly the right position.
4. **F-06** — add a `futures_hedge_year` driver/artifact (and a profitability band) so the fixed-seed effects are published.
5. **F-08, F-07** — document/clarify the standing and limit-order seams and add a market-price read tool for full orientation.
6. **F-10** — re-run the seed-1 probe when I/O permits and confirm the predicted cash/margin/NAV effects.
