# Findings and fixes — futures-margin-liquidation farmer

Original v2 re-derivation from current source. Every section-4 symbol was opened and its callers traced (with retries around intermittent 9p EIO). The intended `--seed 1` dispatcher/driver probe could not run: all available bun binaries failed with `EIO reading ...` / `Input/output error` / missing paths; direct source reads intermittently raised EIO and were retried. No live model provider was invoked; settlement evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage docs in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Margin-call warning uses a different mark and notional than liquidation; no proactive `MARGIN_CALL_WARNING` alert. | 1, 4, 5 |
| F-02 | Medium | Liquidation marks at spot while MTM/close use the deferred mark, so P&L can disagree across paths. | 4, 5 |
| F-03 | Medium | Position ids derive from array length and can collide; liquidation notice id not deduplicated. | 2, 5 |
| F-04 | Medium | No fixed-seed call/liquidation/beyond-margin scenario; no margin/P&L evidence fields. | 8 |
| F-05 | Low | Stale 4% maintenance description in the tool and engine comment (live rate is 6%). | 3, 5 |
| F-06 | Low | Futures never touch buyer standing or receivables; scope undocumented. | 6 |
| F-07 | Low | No dedicated price/positions read tool; agent relies on the `marketPositions` observation slice. | 1 |
| F-08 | Info (works) | 8% debit, balanced settlement in all P&L regimes, nightly MTM/expiry/liquidation, margin NAV bucket and engine-only marks are genuinely live. | all |
| F-09 | Info | Fixed-seed runtime probe unreproducible under intermittent EIO; no runtime result fabricated. | all |

---

## F-01 — Medium-High — warning math diverges from liquidation

- **Evidence:** `Observation.marginCallRisk` is `position.marginCents + position.unrealizedCents < maintenanceFloor` with `maintenanceFloor = entryPriceCents × qty × FUTURES_MAINTENANCE_MARGIN_RATE` and `unrealizedCents` from `futuresMarkPriceCents` (`src/farmbench/engine/observe-views.ts:391-422`). `enforceFuturesMaintenance` instead recomputes `mark = marketPrice(...)` (spot), `notional = mark × qty` and `floor = notional × 0.06` (`src/farmbench/engine/market-system.ts:837-847`). No `MARGIN_CALL_WARNING` alert exists; the only notice is post-liquidation `MARGIN_LIQUIDATION` (`:869-879`). [[lat.md/events-markets#Contracts and futures]]
- **Effect:** the agent can be warned when no call occurs, or liquidated with no warning, so the "watch P&L and survive a call" loop cannot be steered safely.
- **Fix:** introduce one `marginEquity`/`maintenanceFloor` helper (same mark, same mark-based notional) used by observation, warning and liquidation; emit a state-derived `MARGIN_CALL_WARNING` with `enablingTool:'close_position'` before breach.

## F-02 — Medium — liquidation mark ignores the term structure

- **Evidence:** MTM (`market-system.ts:1035-1040`), voluntary close (`src/farmbench/tools/registry/markets.ts:841-845`) and expiry (`:1081-1085`) use `futuresMarkPriceCents`, while forced liquidation uses raw spot `marketPrice` (`market-system.ts:837-839`). All are live on the night/tick path.
- **Effect:** a deferred contract can show an unrealized P&L that differs from the P&L realized by liquidation, making the MTM view misleading under exactly the stress the persona cares about.
- **Fix:** have maintenance call `futuresMarkPriceCents(market, position, clock.yearIndex, clock.day)` with the stored expiry, consistent with close and expiry.

## F-03 — Medium — id collision and duplicate notice ids

- **Evidence:** `buy_futures` id is `FUT-<year>-<day>-<positions.length+1>` (`src/farmbench/tools/registry/markets.ts:759`); `close_position` finds by `findIndex` (`:828-834`), and liquidation filters by `candidate.id !== position.id` (`src/farmbench/engine/market-system.ts:865-867`). The liquidation notice id is raw `NOTICE-MARGIN-${position.id}` (`:873`), unlike expiry's `uniqueNoticeId` (`:1106-1109`).
- **Effect:** same-day open→close→open can duplicate an id, causing the wrong position to be closed/liquidated and duplicate notice entries.
- **Fix:** use a monotonic internal id that survives closes, remove by index/unique key, and wrap the liquidation notice in `uniqueNoticeId`.

## F-04 — Medium — no liquidation evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:95-124` exercises only `buy_futures`+`close_position` (long, deliveryDay 200); no call/liquidation/beyond-margin scenario exists, and baseline fields (`:14-45`) have no margin/P&L/liquidation counters. The `accounts_payable` branch (`src/farmbench/engine/market-system.ts:806-813`) is unexercised by any committed artifact. [[lat.md/validity-evidence#Baselines]]
- **Effect:** balanced forced-liquidation accounting is source-verified but not fixed-seed evidenced, and no hedge score band is published.
- **Fix:** add a `futures_margin_call` scenario (adverse move → liquidation, plus loss > margin) and publish margin/P&L/liquidation NAV counters.

## F-05 — Low — stale maintenance description

- **Evidence:** the `buy_futures` description says "4% maintenance" (`src/farmbench/tools/registry/markets.ts:683-684`) and the engine comment says "below 4%" (`src/farmbench/engine/market-system.ts:825-828`), but the live constant is `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` (`src/farmbench/engine/markets.ts:78-79`).
- **Effect:** an agent sizing a hedge from published terms understates call risk by a third.
- **Fix:** update both strings to 6% and add a doc/constant parity assertion.

## F-06 — Low — standing/receivables scope undocumented

- **Evidence:** futures post only `margin`, `cash`, `marketing`, `other_income` and `accounts_payable` (`src/farmbench/engine/market-system.ts:780-822`, `src/farmbench/tools/registry/markets.ts:773-789,852-869`); there is no `getReputationScore`/receivables effect on the hedge path.
- **Effect:** an agent expecting hedging to build buyer standing has no mechanic; the limitation is discoverable only by trial.
- **Fix:** document explicitly in [[lat.md/events-markets#Contracts and futures]] and the tool descriptions.

## F-07 — Low — no dedicated futures read tool

- **Evidence:** retry-verified scan finds no registered `get_market_price`/`get_futures_positions` tool; position data is observable only through `SalesObservation.marketPositions` (`src/farmbench/engine/observe.ts:643-644`, `src/farmbench/engine/observe-views.ts:379-426`) and spot via `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324-1355`).
- **Effect:** no on-demand deferred quote/positions read; the agent must rely on the observation slice, whose warning math is wrong (F-01).
- **Fix:** add a read-only `get_futures_positions` tool returning the same view plus engine close, sharing the F-01 helper.

## F-08 — Info (verified working, no fix required)

- `FUTURES_INITIAL_MARGIN_RATE` drives a balanced `margin`/`cash` debit with resync (`src/farmbench/tools/registry/markets.ts:735-789`); `futuresSettlementEntries` balances profit, partial-loss and excess-loss regimes (`src/farmbench/engine/market-system.ts:780-822`).
- Nightly MTM, expiry settlement and forced liquidation are wired (`market-system.ts:251-253,1027-1058,1066-1121,829-883`), and the maintenance threshold is now 6% (`src/farmbench/engine/markets.ts:78-79`).
- Margin is a scored NAV asset (`src/farmbench/engine/market-system.ts:911-913`; `src/farmbench/engine/scoring.ts:408,436,473,494,515`), and the committed scenario records `ledgerBalanced:true` (`docs/reference/scripted-year-baseline.json:95-124`).
- Entry/mark/liquidation prices are engine-derived (`src/farmbench/tools/registry/markets.ts:707-714,838-845`; `src/farmbench/engine/markets.ts:91-103`).
- **Effect:** the prompt's suspected seam — unbalanced margin/P&L — does **not** hold; an adverse hedge produces a balanced posting or bounded payable.
- **Fix:** none; preserve these paths when fixing F-01–F-04 and lock them with tests.

## F-09 — Info — fixed-seed probe unavailable

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `error: EIO reading ".../src/farmbench/cli/commands/smoke.ts"`; retries with other binaries returned `Input/output error` or missing paths. Several source reads raised `FileSystem.stat/open` EIO and were retried. No live model provider was invoked.
- **Effect:** no fresh runtime observation of a hedged season can be reported; findings rely on source caller chains and the committed artifact, and no probe result was fabricated.
- **Fix:** re-run a fixed-seed dispatcher probe when I/O is healthy and reconcile it against F-08's predicted cash/margin/NAV deltas.

## Resolved since v1

- **No futures observability (v1 F-01): fixed.** `SalesObservation.marketPositions` with mark/unrealized/margin/expiry is populated at `src/farmbench/engine/observe-views.ts:379-426` and declared at `src/farmbench/engine/observe.ts:643-644`.
- **No nightly MTM / 4% unreachable call (v1 F-02): fixed.** `markFuturesToMarket` runs nightly (`src/farmbench/engine/market-system.ts:252,1027-1058`) and the maintenance rate is 0.06 (`src/farmbench/engine/markets.ts:78-79`).
- **Margin missing from NAV (v1 F-03): fixed.** `futuresMarginAssetCents` feeds `NavBreakdown` (`src/farmbench/engine/scoring.ts:408,436,473,494,515`).
- **Expiry write-only (v1 F-04): fixed.** `settleExpiredFutures` runs nightly at `src/farmbench/engine/market-system.ts:251,1066-1121`.
- **No fixed-seed futures evidence (v1 F-06): fixed.** `docs/reference/scripted-year-baseline.json:95-124` records the `futures_options_settlement` scenario with `buy_futures`/`close_position` OK and `ledgerBalanced:true`; driver at `src/farmbench/runner/scripted.ts:1038-1055`.
- **Balanced settlement/caller-price rejection (v1 F-09): confirmed still working** at `src/farmbench/engine/market-system.ts:780-822` and `src/farmbench/tools/registry/markets.ts:707-714,838-845`.

## Recommended fix order

1. **F-01, F-02** — share one mark/floor helper across MTM, warning and liquidation, and add the proactive call alert.
2. **F-03** — make ids collision-safe and deduplicate the liquidation notice.
3. **F-04** — publish a fixed-seed liquidation/beyond-margin scenario with margin/P&L counters.
4. **F-05, F-06, F-07** — correct the 4% documentation, document the standing scope, and add a positions read tool.
5. **F-09** — re-run fixed-seed probes when the mount permits and reconcile with F-08.
