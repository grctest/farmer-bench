# Findings and fixes — cash-bid-weight-advice farmer

Severity-ranked findings from a source-verified audit of the cash-bid/weight-advice signal loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, including dispatcher context, tool assembly, night passes, scheduled-item processing, sale settlement, and NAV inputs. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on `src/**` for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`; mechanic findings rest on source caller chains and committed unit tests. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Cash bids and weight advice are genuinely seeded and tool-reachable, but **no sale path consumes them**; interpreting the signal cannot move cash, receivables, NAV, or standing. | 1–4, 8 |
| F-02 | **High** | `place_limit_order` records intent only and has **no executor**: `limit_order` scheduled items are never filled, expired, cancelled, or posted. | 4, 6 |
| F-03 | Medium-High | The only caller-supplied bid price accepted anywhere in the market surface sits in the dead limit-order tool; the live advisory bid is unlabelled. | 2, 6, 7 |
| F-04 | Medium-High | No signal-driven driver or counterfactual exists; all three fixed seeds lose ~$49k–$56k and the scripted driver sells without reading any signal. | 8 |
| F-05 | Medium | `buildObservation` exposes no bid/advice field and the `market_rhythm` opportunity advertises only report-day opt-in, so the signal is not discoverable. | 1, 4 |
| F-06 | Medium | `weightClassAdvice` has a dead `finish` branch, fixed kg bands with no economics, and no herd id; no livestock sale path calls it. | 3 |
| F-07 | Medium | The crop-sale redirect names `settle_elevator`, which has no registered tool; lifecycle chains and an exploit probe reference the same phantom tool. | 5, 7 |
| F-08 | Low | Rhythm seam is seeded by `createSession` but not by `createRun`, and no dispatcher test covers `action=bid`/`action=weight`. | 1, 5, 7 |
| F-09 | **Info (works)** | Seeded noisy bid tied to a real close, live weight signal, working `manage_markets` routes, engine-quote settlement, caller-price rejection, cash/receivable/NAV/standing effects, live Night price step. | all |
| F-10 | Info | Fixed-seed runtime probe unreproducible in this environment (`EIO reading .../rng.ts` / `.../facade.ts`); no result fabricated. | all |

---

## F-01 — Critical — the signal layer never reaches settlement

- **Evidence:** `cashBidCents` (`src/farmbench/engine/market-rhythm.ts:132-147`) has exactly one production caller — the `action=bid` tool (`src/farmbench/tools/registry/market-rhythm.ts:55-62`) — and `weightClassAdvice` (`:150-162`) similarly only feeds `action=weight` (`registry/market-rhythm.ts:63-96`). A full `src/farmbench` grep for both names finds no consumer in any sale path. `sell_spot` prices from `counterpartySalePriceCents` (`src/farmbench/tools/registry/markets.ts:200-217`) and `send_to_processing` from `herd.avgWeightKg * 2.20462 * dressing * catalogPrice` (`:1463-1496`). Both tools return `state` unchanged on the signal routes (`registry/market-rhythm.ts:56-61,84-95`). [[lat.md/events-markets#Markets and prices]]
- **Effect:** the persona's entire edge is cosmetic. A perfect bid/advice interpretation produces the same cash, receivables, NAV, and buyer standing as ignoring the signals, so the strategy is not playable as documented.
- **Fix:** add `action:'sell_signal'` to `marketRhythmToolEntries` accepting `lotId`/`herdId`/`quantity`; call `cashBidCents`/`weightClassAdvice` engine-side, then invoke the existing `sellSpotLot` (`src/farmbench/engine/markets.ts#sellSpotLot:376`) or processing-receivable path with the engine quote. Alternatively add `signalId` to `sell_spot`/`send_to_processing` and have them price the signal-derived lot. Add a seeded test asserting a `sell` advice at a favourable bid increases cash/NAV and records reputation.

## F-02 — High — `place_limit_order` is an intent-only no-op with no executor

- **Evidence:** the tool (`src/farmbench/tools/registry/markets.ts:761-789`) appends `{id:'SCHED-n', dueDay, kind:'limit_order', amountCents}` to `state.scheduled` and returns `status:'resting', fillSimulated:false, cashEffectCents:0` (`:771-785`); its own description says fills are not simulated. A full `src/farmbench` grep finds `'limit_order'` only in those two lines and `fillSimulated`/`cashEffectCents` only in the same result. `PAYABLE_SCHEDULED_KINDS` is `{contractor_booking, lease_payment, coop_capital_call}` (`src/farmbench/engine/finance/obligations-night.ts:46-50`). The committed test asserts only the no-fill contract (`tests/unit/tools/wave-c-integrity.test.ts:82-94`). [[lat.md/tool-domains#Result codes]]
- **Effect:** an agent that "places" a limit order at its interpreted bid changes nothing but the scheduled array; there is no fill, expiry, cancel, notice, or ledger posting, and the order can never become a receivable.
- **Fix:** either remove the tool or implement `settleLimitOrdersNight` inside `createMarketSystem` (`src/farmbench/engine/market-system.ts#createMarketSystem:102`) to compare each resting order against `counterpartySalePriceCents`, call `sellSpotLot`, post the ledger, record reputation, and emit fill/expiry notices; add `cancel_limit_order` and a unique id from `src/farmbench/core/ids.ts#uniqueNoticeId`.

## F-03 — Medium-High — caller price accepted only on the dead tool; advisory bid unlabelled

- **Evidence:** `place_limit_order` stores `amountCents: numberArg(input,'priceCents',0)` (`src/farmbench/tools/registry/markets.ts:775`) with no engine-quote check, while every real sale tool rejects or ignores caller prices — `sell_spot` `INVALID_SALE` (`:184-194`), `sign_marketing_contract` rejects `price`/`priceCents` (`:860-878`), `sell_forage` uses catalog price (`:994-1005`), `sell_product` ignores `FINISHED_GOOD_PRICE_ARGS` (`:81-88,1048-1077`). `manage_markets action=bid` returns only a bare `bidCents` (`src/farmbench/tools/registry/market-rhythm.ts:60`) with no `isSettlementPrice` flag. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Effect:** the only market tool that appears to honour a caller price is a dead end, while the live advisory number has no provenance marker — an agent can plan margins against the wrong price or assume a forged limit price will fill.
- **Fix:** reject `priceCents` in `place_limit_order` (or derive the threshold from `cashBidCents` server-side), and add `isSettlementPrice:false`, `engineQuoteCents`, and `enablingTool:'sell_spot'` to the `action=bid` result; add a dispatcher test forging `priceCents` on both tools and asserting no cash/ledger change.

## F-04 — Medium-High — no signal-driven artifact and no profitable fixed seed

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`. The scripted driver sells unconditionally (`src/farmbench/runner/scripted.ts:590`), makes no `manage_markets` call, and no scenario library entry exercises `cashBidCents`/`weightClassAdvice`. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state the reference is evidence, not a profitability claim, and no profitability floor is enforced.
- **Effect:** there is no published score band or counterfactual showing whether bid/advice timing beats a naive seller, so regressions that render the signal cosmetic cannot be detected and the persona cannot be scored on its own edge.
- **Fix:** add a `cash_bid_weight_advice` driver/scenario that reads the signals each morning and sells on a declared rule, publish its NAV band, and add a seeded counterfactual asserting higher net cash and terminal NAV than a naive harvest sale; enforce a profitability floor once fixed costs/yields are calibrated. [[lat.md/validity#Calibration and performance]]

## F-05 — Medium — signals are not discoverable from the observation

- **Evidence:** a grep of `src/farmbench/engine/observe.ts` for `cashBid|weightClass|bidCents|manage_markets` returns nothing; `buildObservation` publishes `marketRhythmAlerts` (`:965`) and `marketReport:{enabled,appliedReports}` (`:1264-1271`) but no bid or advice field. The only published hint is `profit-opportunities.ts#visibleProfitOpportunities:284-288` (`label:'Opt into scheduled market report days'`, relevance 5 at `:501-502`, capped to a four-item slice). Exact quotes are a separate tool (`src/farmbench/tools/registry/observe.ts#get_market_prices:743-752`). [[lat.md/tools#Observations]]
- **Effect:** a text-only agent has no default-view cue that bids or sell/wait advice exist, and the one opportunity it may see describes a different action; the signal must be guessed before it can be used.
- **Fix:** add `cashBids`/`weightAdvice` arrays to `Observation`, emit per-lot/herd alerts carrying `enablingTool:'manage_markets'` and exact arguments, relabel/raise the opportunity relevance, and exempt it from the four-item truncation when saleable inventory or a market-ready herd exists.

## F-06 — Medium — weight advice is static, partly dead, and herd-agnostic

- **Evidence:** `WeightClassAssessment.advice` declares `'wait'|'sell'|'finish'` (`src/farmbench/engine/market-rhythm.ts:36-40`) but `weightClassAdvice` returns only `wait` or `sell` (`:150-162`) against constant `WEIGHT_CLASSES` kg bands (`:30-33`). The tool takes caller `weightKg` with no `herdId` (`src/farmbench/tools/registry/market-rhythm.ts:83`; fallback keys in `src/farmbench/tools/input-schema-fallbacks.json`). `send_to_processing` computes payout from `avgWeightKg` directly (`:1463-1496`) and never calls the advice helper. [[lat.md/marketing-channels#Direct channels]]
- **Effect:** the agent cannot ask "should I finish this herd?" with a supported answer, cannot bind advice to a real animal, and gets no economics (price, feed cost, gain, slot capacity) to justify waiting.
- **Fix:** implement the `finish` branch, add `herdId` and derive weight from `state.livestock`, return marginal-gain economics plus `enablingTool:'send_to_processing'`, and surface `weightClass`/`advice` in the processing-sale result; add a test covering all three advice values.

## F-07 — Medium — the `settle_elevator` redirect points at an unregistered tool

- **Evidence:** `sell_product` returns `redirect:['sell_spot','settle_elevator']` for crop products (`src/farmbench/tools/registry/markets.ts:1095-1104`) and the delivery-required message names it (`:285`), while `src/farmbench/engine/lifecycle-chains.ts:152` and `src/farmbench/validity/engine-exploits.ts:162` also invoke it. A full `src/farmbench` grep finds no `name:'settle_elevator'` registration; the registered `settle_*` tools are energy, biogas, machine auction, negotiated sale, option, ecosystem credits, specialty contracts, and crop share.
- **Effect:** an agent following the advertised second option after a crop-product rejection calls a nonexistent tool, wasting a round and possibly looping; an exploit probe that should verify caller-price rejection on elevator settlement instead hits an unknown tool.
- **Fix:** register `settle_elevator` as a thin alias of the graded `sellSpotLot` elevator path with engine-derived pricing, or remove it from the redirect, the lifecycle chain, and the exploit probe; add a registry-inventory test asserting every redirected tool name resolves.

## F-08 — Low — seam and test coverage differ by run path

- **Evidence:** `createSession` seeds `extendedSystems.marketRhythm = {appliedReports:[]}` (`src/farmbench/runner/dispatcher.ts:366-377`), but `createRun`/`buildStartingState` do not, and `advanceMarketRhythmNight` returns state unchanged when the seam is absent (`src/farmbench/engine/market-rhythm.ts:83`). `tests/unit/engine/market-rhythm.test.ts:92-111` covers `calendar` reachability but never `action=bid` or `action=weight` through `invokeTool`. [[lat.md/events-markets#Market report rhythm]]
- **Effect:** engine-only runs silently lose report alerts and price steps, and the two signal routes the persona depends on have no end-to-end dispatcher test, so wiring regressions could pass the suite.
- **Fix:** initialise the seam in `createRun`/`buildStartingState`, emit a notice when a Night tick sees no seam, and add dispatcher tests asserting `action=bid`/`action=weight` results and that they leave cash/ledger unchanged (the advisory contract).

## F-09 — Info (verified working, no fix required)

- `cashBidCents` is seeded on the isolated `markets.report` stream, bounded ±2% around a live `state.market.pricesCents` close, and run-seeded through dispatcher context (`src/farmbench/engine/market-rhythm.ts:132-147`; `src/farmbench/runner/dispatcher.ts:1308-1314`; `src/farmbench/engine/markets.ts#stepMarketPrices:253`). [[lat.md/simulation#Determinism]]
- `weightClassAdvice` gives a non-constant light/target/heavy signal with live tool and test coverage (`market-rhythm.ts:150-162`; `registry/market-rhythm.ts:63-96`; `tests/unit/engine/market-rhythm.test.ts:86-90`).
- `manage_markets` routes exist, are registered once, and accept real args through fallback schemas (`registry/market-rhythm.ts:20-103`; `src/farmbench/tools/registry.ts:62,115`; `src/farmbench/tools/input-schema-fallbacks.json`).
- `advanceMarketRhythmNight` has a live Night caller in the always-present finance system and mutates real market prices (`src/farmbench/engine/finance-system.ts:54,122`; `src/farmbench/engine/systems.ts:135,184-193`).
- Real settlement: `sell_spot` rejects caller prices and routes through `sellSpotLot` to cash/receivables (`registry/markets.ts:184-217,440-538`; `src/farmbench/engine/markets.ts:445-484`), records reputation (`:539-543`) and buyer standing (`:632-653`), and `send_to_processing` books a collected receivable (`registry/markets.ts:1359+,1463-1496`; `market-system.ts:642+`). [[lat.md/finance#Ledger]]

## F-10 — Info — fixed-seed runtime probe unreproducible in this environment

- The attempted probe `bun -e "import { createRun } from './src/farmbench/engine/facade.ts'"` fails with `error: EIO reading "/workspace/farmer-bench/src/farmbench/engine/facade.ts"` under `/workspace/.tools/bun`; the brief records the same class of failure on `src/farmbench/core/rng.ts` across all available bun binaries. No probe output is fabricated.
- Re-run on a clean filesystem and attach observed `bidCents`, `weightClassAdvice` results, ledger postings, buyer standing, and terminal NAV to Stage 8; use that run to confirm the source-verified F-01 bridge after it is implemented.

## Recommended fix order

1. **F-01, F-02** — make the signal executable and give limit orders a real executor (or remove them); without this the loop cannot function.
2. **F-03, F-07** — close the caller-price and redirect gaps before wiring execution, so an executor cannot mint or misroute value.
3. **F-05, F-06** — make bids/advice observable and economically meaningful (herd-bound, `finish` implemented, enabling tools attached).
4. **F-08** — unify the seam across run paths and add dispatcher tests for `action=bid`/`action=weight`.
5. **F-04** — add the signal-driven driver, counterfactual, published score band, and eventually a profitability floor.
6. **F-10** — re-run the fixed-seed probe in a clean environment to confirm the runtime chain and update Stage 8.
