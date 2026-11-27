# Findings and fixes — cash-bid-weight-advice farmer

Original v2 source audit of the cash-bid/weight-advice signal loop. Each section-4 symbol was opened in current source and all callers traced (tool registry, night executor, settlement, NAV, driver). v1 findings were re-derived. The fixed-seed probe could not run (`bun` EIO on `cli/commands/verify-bundle.ts` and `catalog/loader.ts`); no live model provider was used and no result fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Both signals are live but advisory-only: no sale path consumes `cashBidCents` or `weightClassAdvice`. | 1–4, 8 |
| F-02 | **High** | Night limit-order executor now exists, but the tool contract still says fills are not simulated and the baseline still records 0 cash. | 6, 8 |
| F-03 | Medium-High | Advisory `bidCents` unlabelled; caller price threshold accepted on a live tool; `sell_spot` schema advertises a rejected price. | 2, 7 |
| F-04 | Medium-High | No signal-driven driver/counterfactual; seed 1 unprofitable. | 8 |
| F-05 | Medium | Observation exposes no bid/advice field; the one opportunity describes report opt-in. | 1 |
| F-06 | Medium | `weightClassAdvice` `finish` branch dead, kg bands static, no `herdId`, no economics. | 3 |
| F-07 | Low | Rhythm seam seeded by `createSession` but not `createRun`; no dispatcher test for `action=bid`/`action=weight`. | 1, 5 |
| F-08 | Info (works) | Seeded bid tied to a real close, live weight signal, registered routes, engine-quote settlement with caller-price rejection, live Night price step. | all |
| F-09 | Info | Fixed-seed probe unreproducible in this environment (`EIO` on `src/**`); no result fabricated. | all |

---

## F-01 — Critical — signals never reach settlement

- **Evidence:** `cashBidCents` (`src/farmbench/engine/market-rhythm.ts:137-152`) and `weightClassAdvice` (`:154-167`) have exactly one production caller each — the advisory `manage_markets action=bid`/`action=weight` handlers (`src/farmbench/tools/registry/market-rhythm.ts:55-96`), which return `state` unchanged. A full `src/farmbench` search finds no consumer in `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-167`) or `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1026-1048`). `[[lat.md/events-markets#Market report rhythm]]`
- **Effect:** a perfect bid/advice interpretation yields the same cash, receivables, NAV and buyer standing as ignoring the signals. The persona's entire edge is cosmetic.
- **Fix:** add `action:'sell_signal'` to `marketRhythmToolEntries` with `lotId`/`herdId`/`quantity`, call the helpers engine-side and invoke `sellSpotLot` or the processing-receivable path at the engine quote; add a seeded test asserting a favourable sell advice raises cash/NAV and records reputation.

## F-02 — High — live executor contradicted by tool contract and artifact

- **Evidence:** `place_limit_order` description "fills are NOT simulated ... never moves cash" (`registry/markets.ts:237-238`) and result `fillSimulated:false, cashEffectCents:0` (`:262-271`) contradict `settleLimitOrdersNight` (`market-system.ts:915-1019`, live call at `:254`), which fills at `marketPrice` via `sellSpotLot`, posts `LIMIT_ORDER_FILLED` and cash, and records reputation; `tests/unit/engine/p0-markets-core-integrity.test.ts:285-335` asserts cash increases. The committed `limit_order_fill` scenario parks no lot and still shows `NOT_SIMULATED`/0 cash (`docs/reference/scripted-year-baseline.json:75-93`; `runner/scripted.ts:1029-1037`).
- **Effect:** an agent following the published contract will not use the one generic bridge that could convert a signal into a real fill; the artifact cannot detect a fill regression.
- **Fix:** rewrite the tool description/result to describe Night fills at engine quote, require `productId`/`lotId`/`quantity`, and update the scenario with a saleable lot.

## F-03 — Medium-High — price provenance markers missing

- **Evidence:** `manage_markets action=bid` returns a bare `{crop,bidCents}` (`tools/registry/market-rhythm.ts:55-62`) with no `isSettlementPrice:false`/`engineQuoteCents`/`enablingTool`; `place_limit_order` stores `amountCents: numberArg(input,'priceCents',0)` (`registry/markets.ts:255`) though the executor only uses it as a threshold (`market-system.ts:944-960`); `sell_spot`'s fallback schema advertises `priceCents` (`input-schema-fallbacks.ts:424,471-478`) but the handler rejects it (`markets-tool-sell-spot.ts:132-144`).
- **Effect:** planning margins from the bid or assuming a forged limit price fills can mislead the agent; the published tool contract is internally inconsistent.
- **Fix:** mark advisory outputs explicitly, reject/relabel caller price inputs, and add a dispatcher forgery test asserting unchanged cash/ledger.

## F-04 — Medium-High — no signal evidence and seed 1 unprofitable

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-44` records seed 1 −470,673c unprofitable, seeds 2/3 profitable, one harvested lot; the scripted driver sells unconditionally and never calls `manage_markets` (`runner/scripted.ts:685-733`). No `cash_bid_weight_advice` driver exists. `[[lat.md/validity-evidence#Baselines]]`
- **Effect:** no score band or counterfactual can prove signal timing beats a naive seller; seed 1 still fails a profitability floor.
- **Fix:** add a signal-driven driver/counterfactual with published NAV band; enforce a calibrated profitability floor after F-01 lands.

## F-05 — Medium — signals not discoverable

- **Evidence:** no `cashBid`/`weightClass` field or alert exists in `observe.ts`/`observe-views.ts` (the sale-lot quote at `observe-views.ts:325-375` is a different slice); the `market_rhythm` opportunity advertises report opt-in only (`profit-opportunities.ts:284-288,622`). `[[lat.md/tools#Observations]]`
- **Effect:** a text-only agent has no default-view cue that bids or sell/wait advice exist.
- **Fix:** add bid/advice observation arrays and per-lot/herd alerts with `enablingTool:'manage_markets'` and exact arguments.

## F-06 — Medium — weight advice static and herd-agnostic

- **Evidence:** `WeightClassAssessment.advice` declares `'wait'|'sell'|'finish'` (`market-rhythm.ts:40-45`) but the helper returns only `wait`/`sell` (`:154-167`); the tool takes caller `weightKg` with no `herdId` (`tools/registry/market-rhythm.ts:83`); `send_to_processing` prices from `avgWeightKg` directly (`registry/markets.ts:1026-1048`).
- **Effect:** the agent cannot ask whether to finish a herd, cannot bind advice to an animal, and gets no economics to justify waiting.
- **Fix:** implement `finish`, bind `herdId`, derive weight from `state.livestock`, return marginal-gain economics and `enablingTool:'send_to_processing'`.

## F-07 — Low — seam/test coverage asymmetry

- **Evidence:** `createSession` seeds `marketRhythm` (`runner/dispatcher.ts:362-373`) but `createRun`/`buildStartingState` do not; `tests/unit/engine/market-rhythm.test.ts:81-111` covers `cashBidCents` and calendar but no dispatcher invocation of `action=bid`/`action=weight`.
- **Effect:** engine-only runs lose report alerts/steps, and wiring regressions on the two signal routes could pass the suite.
- **Fix:** initialize the seam in `buildStartingState` and add dispatcher tests for both actions.

## F-08 — Info (verified working, no fix required)

- Seeded ±2% bid around a live close on the `markets.report` stream: `market-rhythm.ts:137-152`; `tests/unit/engine/market-rhythm.test.ts:81`.
- Non-constant weight signal and registered `manage_markets` routes: `market-rhythm.ts:154-167`; `tools/registry/market-rhythm.ts:20-103`; `tools/registry.ts:63,118`.
- Live Night price step: `finance-system.ts:141`; `market-rhythm.ts:83-133`.
- Real settlement and anti-mint: `markets-tool-sell-spot.ts:132-167,476-496`; `market-system.ts:890-904,915-1019`; `markets.ts:567-681`; `reputation.ts:154-161`; NAV `observe.ts:1273`.

## F-09 — Info — fixed-seed probe unreproducible

- **Evidence:** `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` → `EIO reading ".../cli/commands/verify-bundle.ts"`; `bun -e "import {createRun} from './src/farmbench/engine/facade.ts'"` → `EIO reading ".../catalog/loader.ts"`. Only `node_modules/.bin/bun` (v1.3.14) was available. No live model provider invoked.
- **Effect:** no runtime observation of bid values, advice, fill or NAV; all findings are source-verified or artifact-backed.
- **Fix:** re-run the fixed-seed probe in a clean filesystem and attach observed results to Stage 8; no code change.

## Resolved since v1

- **v1 F-02 (limit order has no executor):** fixed — `settleLimitOrdersNight` at `src/farmbench/engine/market-system.ts:922-1019`, live caller at `:254`, fill assertion at `tests/unit/engine/p0-markets-core-integrity.test.ts:285-335`; residual documentation gap is F-02 above.
- **v1 F-07 (`settle_elevator` phantom tool):** fixed — registered at `src/farmbench/tools/registry/logistics.ts:802-804`.
- **v1 F-03 (caller price accepted on dead tool):** substantially fixed — the only accepting tool now has a live executor that uses the engine quote (`market-system.ts:944-973`); residual labelling/schema gap is F-03.
- **v1 F-04 (all seeds unprofitable):** substantially fixed — seeds 2/3 profitable per `docs/reference/scripted-year-baseline.json:25-44`; seed 1 remains open (F-04).

## Recommended fix order

1. **F-01** — give the signals an executable sale consumer; without it the loop cannot function.
2. **F-02** — align the limit-order tool contract and artifact with the live executor.
3. **F-03, F-05** — mark advisory/settlement prices and make signals observable.
4. **F-06** — make weight advice herd-bound and economically meaningful.
5. **F-07** — unify the seam and add dispatcher tests for both signal routes.
6. **F-04** — add the signal-driven driver/counterfactual and profitability check.
7. **F-09** — restore runtime probes and re-verify before publication.
