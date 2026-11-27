# Findings and fixes — futures-curve farmer

Original v2 re-derivation from current source. Every section-4 symbol was opened and its callers traced (with retries around intermittent 9p EIO). The intended `--seed 1` dispatcher/driver probe could not run: all available bun binaries failed with `EIO reading ...` / `Input/output error` / missing paths; direct source reads intermittently raised EIO and were retried. No live model provider was invoked; evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage docs in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Term structure is not observable before trading: `futuresQuoteCents` has no read tool; `get_market_offers` shows a flat 4.5% forward. | 1, 2, 4 |
| F-02 | High | No futures roll tool; the only roll is forward-family with a caller-set fee and a spot new leg. | 6 |
| F-03 | Medium-High | `CONTRACT_FEE_BANDS` still excludes futures; no expiry-aware/carry fee reaches cash. | 5 |
| F-04 | Medium | No curve/carry counterfactual or spread metric; committed scenario uses one expiry only. | 4, 8 |
| F-05 | Medium | Maintenance liquidation ignores the expiry-aware mark while MTM/close/expiry use it. | 3 |
| F-06 | Medium | Positions unvalidated; length-derived ids can collide. | 3 |
| F-07 | Low | `deferredPayStorageFeeCents` still has no production caller. | 5 |
| F-08 | Info (works) | Expiry-aware entry/mark/convergence, live expiry settlement, margin NAV bucket, engine-only marks and a committed futures scenario are genuinely live. | 2, 3, 7, 8 |
| F-09 | Info | Fixed-seed runtime probe unreproducible under intermittent EIO; no runtime result fabricated. | all |

---

## F-01 — High — curve not observable before trading

- **Evidence:** `futuresQuoteCents` (`src/farmbench/engine/markets.ts:450-488`) has only two callers — `futuresMarkPriceCents` (`markets.ts:508`) and `buy_futures` (`src/farmbench/tools/registry/markets.ts:707`) — neither a read tool. `get_market_offers.forwardPriceCents` is `forwardOfferPriceCents(spot)` (`src/farmbench/tools/registry/observe.ts:1354`), a flat 4.5% markup for every delivery day (`src/farmbench/engine/marketing-contracts.ts:341-354`). [[lat.md/events-markets#Markets and prices]]
- **Effect:** the agent cannot compare near vs deferred quotes or decide whether carry is favourable before committing margin; the only deferred number printed is not the curve.
- **Fix:** add a `get_futures_curve` read tool over a published delivery-day ladder and a `futuresCurve` observation slice with `carryBps`/`seasonalFactor`, plus a metamorphic seed-1 test that two expiries quote differently.

## F-02 — High — no futures roll

- **Evidence:** no `roll_futures` tool exists (retry-verified). `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1272`) is forward-family, called at `src/farmbench/tools/registry/advanced-systems.ts:932-938`, where `newPriceCentsPerUnit` is spot and `feeCentsPerUnit = numberArg(input,'feeCentsPerUnit',0)` (`:931`). A manual close+open marks both legs with the same underlying state at the moment of the call.
- **Effect:** a near→deferred roll has no first-class execution, a caller can choose a zero fee, and the forwarded "roll" cannot realize carry.
- **Fix:** add `roll_futures` pricing both legs from `futuresQuoteCents`, posting the near leg via `futuresSettlementEntries` and charging an engine-derived roll fee; remove/clamp the caller fee in the forward roll. [[lat.md/marketing-channels#Forward contracts and collections]]

## F-03 — Medium-High — no futures fee band reaches cash

- **Evidence:** `CONTRACT_FEE_BANDS` says "Exchange-traded options and futures are out of scope" (`src/farmbench/engine/calibrated-finance.ts:31-45`); `buy_futures` charges only margin (`src/farmbench/tools/registry/markets.ts:735-739`) and `futuresSettlementEntries(marginCents, pnlCents)` has no fee/expiry argument (`src/farmbench/engine/market-system.ts:780-783`).
- **Effect:** a carried position pays no storage/roll cost, so any spread appears as pure profit and cannot be compared net of carry.
- **Fix:** add a `FUTURES_ROLL_FEE_CENTS_PER_BU` band with an expiry component, charge it in the futures settlement/roll path as a `marketing` debit/`cash` credit, and echo `feeCents`. [[lat.md/catalog-domains#Products, markets, and finance]]

## F-04 — Medium — no spread/carry evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:95-124` exercises one `deliveryDay:200` long + close; no near/deferred pair, spread metric or carry counterfactual exists in `:47-336`; no driver targets a curve. [[lat.md/validity-evidence#Baselines]]
- **Effect:** even a live curve cannot be shown to change cash/NAV beyond directional spot movement, so no score band rewards the strategy.
- **Fix:** add a `futures_curve` scenario entering near and deferred contracts and rolling, publishing `curveSpreadCents`/`carryPnlCents` net of fees plus a metamorphic test.

## F-05 — Medium — liquidation ignores the curve mark

- **Evidence:** MTM, close and expiry use `futuresMarkPriceCents` (`src/farmbench/engine/market-system.ts:1035-1040`, `src/farmbench/tools/registry/markets.ts:841-845`, `market-system.ts:1081-1085`), but `enforceFuturesMaintenance` uses raw spot `marketPrice` (`market-system.ts:837-839`).
- **Effect:** a forced liquidation can realize a different P&L from the expiry-aware mark the agent watched, so carry-aware risk management is unreliable.
- **Fix:** use `futuresMarkPriceCents` with the stored expiry in maintenance, sharing one mark across all paths.

## F-06 — Medium — unvalidated positions and colliding ids

- **Evidence:** ids are `FUT-<year>-<day>-<positions.length+1>` (`src/farmbench/tools/registry/markets.ts:759`); `market.positions` has no invariant loop (the invariant hub validates `market.contracts` only). A same-day close/reopen can duplicate an id, and `close_position`'s `findIndex`/liquidation id filter (`registry/markets.ts:828-834`, `market-system.ts:865-867`) cannot disambiguate.
- **Effect:** a roll-like open→close→open sequence can close or liquidate the wrong position.
- **Fix:** monotonic ids and a positions invariant loop (unique id, 1..365 expiry, positive quantity, valid side). [[lat.md/validity#Publication gates]]

## F-07 — Low — dead deferred-pay helper

- **Evidence:** `deferredPayStorageFeeCents` (`src/farmbench/engine/calibrated-finance.ts:107-120`) has no production caller; only `tests/unit/engine/calibrated-finance.test.ts:15,63-64` reference it. By contrast `htaLockFeeCentsPerBu` and `basisLockFeeCentsPerBu` are now live (`src/farmbench/engine/marketing-contracts.ts:56,71`).
- **Effect:** a published storage band is advertised but never charged, so the agent cannot rely on it for deferred-pay economics.
- **Fix:** wire it into the deferred-pay settlement handler or remove it from the public surface and docs.

## F-08 — Info (verified working, no fix required)

- `buy_futures` prices entries from `futuresQuoteCents` with seasonal + carry terms (`src/farmbench/tools/registry/markets.ts:690-714`; `src/farmbench/engine/markets.ts:450-488`) — the v1 "spot regardless of expiry" seam is closed.
- `futuresMarkPriceCents` converges to spot on expiry (`src/farmbench/engine/markets.ts:494-518`); expiry settlement runs nightly (`src/farmbench/engine/market-system.ts:1066-1121`).
- Margin posts balanced cash (`src/farmbench/tools/registry/markets.ts:773-789`; `src/farmbench/engine/market-system.ts:780-822`) and is a scored NAV bucket (`src/farmbench/engine/scoring.ts:408,436,473,494,515`).
- Entry/mark/liquidation prices are engine-derived (`src/farmbench/tools/registry/markets.ts:707-714,838-845`; `src/farmbench/engine/markets.ts:91-103`), and a committed seed-1 futures scenario records `ledgerBalanced:true` (`docs/reference/scripted-year-baseline.json:95-124`).
- **Effect:** the futures *plumbing* and now the entry pricing are real; the missing piece is discovering and rolling the curve.
- **Fix:** none; preserve these paths when implementing F-01/F-02.

## F-09 — Info — fixed-seed probe unavailable

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `error: EIO reading ".../src/farmbench/cli/commands/smoke.ts"`; retries with other binaries returned `Input/output error` or missing paths. Several source reads raised `FileSystem.stat/open` EIO and were retried. No live model provider was invoked.
- **Effect:** no fresh runtime trace of two expiries or a roll can be reported; findings rely on source chains plus the committed artifact, and no probe result was fabricated.
- **Fix:** re-run fixed-seed probes (including the all-fields reference path) once I/O is healthy and attach a near/deferred quote transcript to Stages 2 and 4.

## Resolved since v1

- **Every entry priced at spot regardless of expiry (v1 F-01): fixed.** `buy_futures` calls `futuresQuoteCents` with the parsed delivery day at `src/farmbench/tools/registry/markets.ts:690-714`; quote definition at `src/farmbench/engine/markets.ts:450-488`.
- **No term structure exists (v1 F-02): fixed in pricing.** Seasonal ratio + `FUTURES_CARRY_BPS_PER_DAY` at `src/farmbench/engine/markets.ts:81-85,476-487`; residual gap is observability (F-01) and flat forward read (F-01).
- **Expiry write-only (v1 F-03): fixed.** `futuresMarkPriceCents` reads the stored expiry (`src/farmbench/engine/markets.ts:494-518`) and `settleExpiredFutures` runs nightly (`src/farmbench/engine/market-system.ts:1066-1121`).
- **Three dead fee helpers (v1 F-06): partly fixed.** `htaLockFeeCentsPerBu`/`basisLockFeeCentsPerBu` now have live callers at `src/farmbench/engine/marketing-contracts.ts:56,71`; `deferredPayStorageFeeCents` remains test-only (residual F-07).
- **No futures observation / crowded-out lever (v1 F-07): fixed.** `SalesObservation.marketPositions` at `src/farmbench/engine/observe.ts:643-644`, `src/farmbench/engine/observe-views.ts:379-426`; `hedge_futures` reserved as persona-critical at `observe.ts:13-29`.
- **No futures driver/artifact, margin absent from NAV (v1 F-09): fixed.** `docs/reference/scripted-year-baseline.json:95-124` records `futures_options_settlement`; margin bucket at `src/farmbench/engine/scoring.ts:408,436,473,494,515`.
- **Balanced settlement/engine-quote pricing (v1 F-10): confirmed working** at `src/farmbench/engine/market-system.ts:780-822` and `src/farmbench/tools/registry/markets.ts:707-714,838-845`.

## Recommended fix order

1. **F-01** — expose the curve through a read tool so the persona can compare expiries before trading.
2. **F-02, F-03** — add a `roll_futures` tool with an engine-derived fee so carry can be realized net of cost.
3. **F-04** — publish a near/deferred counterfactual with spread and carry deltas.
4. **F-05, F-06** — unify the liquidation mark and guard positions with unique ids/invariants.
5. **F-07** — wire or retire the dead deferred-pay helper.
6. **F-09** — re-run fixed-seed probes when the mount permits.
