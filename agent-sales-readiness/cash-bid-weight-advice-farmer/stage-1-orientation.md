# Stage 1 — Orientation

Before selling, the agent must be able to see current cash bids and sell/wait weight-class advice alongside the lots and animals it could sell. The good news is that the market state, herd weights, and report calendar are observable through live tools. The bad news is that **neither the bid nor the advice appears in `Observation` at all** — the agent must know to call `manage_markets` proactively, and the only published opportunity advertises report-day opt-in rather than bid/advice reading. Orientation is partial: the data is reachable, but not discoverable from the agent's default view.

## What works

- Exact market closes are readable by `get_market_prices` (`src/farmbench/tools/registry/observe.ts:743-752`, phase `*`), which returns the whole `state.market` object; this is the price the sale actually settles against. [[lat.md/events-markets#Markets and prices]]
- `buildObservation` publishes `marketRhythmAlerts` into `alerts` (`src/farmbench/engine/observe.ts:126,965`) and a `marketReport:{enabled, appliedReports}` view when the seam exists (`:1148,1264-1271`); `createSession` seeds that seam for dispatcher runs (`src/farmbench/runner/dispatcher.ts:366-377`). [[lat.md/tools#Observations]]
- Herd state exposes `avgWeightKg` (`src/farmbench/engine/observe.ts:723-725`), the input an agent needs before calling `manage_markets action=weight`; inventory lots with `grade`, `moisturePct`, and `valueCents` are readable via `get_inventory` (`src/farmbench/tools/registry/observe.ts:333-350`).
- `visibleProfitOpportunities` publishes a `market_rhythm` entry pointing at `manage_markets` (`src/farmbench/engine/profit-opportunities.ts:284-288`), gated on `state.market !== undefined` (`:401`).

## What is broken or missing for an AI agent

- **No bid or advice in the observation.** `buildObservation` has no `cashBid`, `bidCents`, `weightClass`, or `sellWait` field: a grep of `src/farmbench/engine/observe.ts` for `cashBid|weightClass|manage_markets|bidCents` returns nothing. The agent cannot tell from its default packet that a bid or a sell/wait signal even exists; only a pre-existing recipe would prompt the tool call.
- **The opportunity mislabels the tool's value.** The only advertised hint is `label:'Opt into scheduled market report days'` (`profit-opportunities.ts:284-288`), which describes `action:'enable'`, not `action:'bid'` or `action:'weight'`; its relevance is 5 unless a co-op/counterparty domain is active (`:501-502`) and the observation slice is capped at four opportunities. A text-only agent is therefore unlikely to discover the signal it is supposed to trade.
- **No enabling-tool alert tied to a lot or herd.** `marketRhythmAlerts` emits only `"<report> due in N day(s)"` at `severity:'low'` (`src/farmbench/engine/market-rhythm.ts:165-187`) and carries no `enablingTool:'manage_markets'`, lot id, or herd id. [[lat.md/tool-domains#Result codes]]
- **Livestock bids are structurally unavailable.** `cashBidCents` indexes `state.market.pricesCents[marketCrop(crop)]` and returns `null` for `cattle`/`hog` (`market-rhythm.ts:137-138`; `src/farmbench/engine/markets.ts#marketCrop:330-334`), so a livestock-oriented agent gets `bidCents:null` from `action=bid` even though `action=weight` works for that species.
- The rhythm seam is created by `createSession` but not by `createRun`/`buildStartingState`, so engine-only observation runs silently lose the report view while the bid helper still works — an inconsistency the agent cannot see ([[lat.md/events-markets#Market report rhythm]]).

## How to fix

1. Add `cashBids: {cropId,bidCents,engineQuoteCents,isSettlementPrice:false}[]` and `weightAdvice: {herdId,species,weightKg,cls,advice,targetKg}[]` to `Observation`, populated from `cashBidCents` and `weightClassAdvice` for the agent's own lots/herds.
2. Extend `marketRhythmAlerts` (or add `bidAndAdviceAlerts`) to emit one low-severity alert per lot/herd with `enablingTool:'manage_markets'`, the exact `action`/arguments, and `lotId`/`herdId`.
3. Relabel and raise the relevance of the `market_rhythm` opportunity to advertise `action:'bid'`/`action:'weight'`, and exempt it from the four-item truncation when the agent holds saleable inventory or a market-ready herd.
4. Return an explicit `bidUnavailable` reason (rather than bare `null`) for livestock crops so the agent does not wait for a bid that cannot exist.

## Evidence

- `src/farmbench/engine/observe.ts:126,965,1148,1264-1271,723-725`; `src/farmbench/tools/registry/observe.ts:333-350,743-752`; `src/farmbench/engine/profit-opportunities.ts:284-288,401,501-502`; `src/farmbench/engine/market-rhythm.ts:137-138,165-187`; `src/farmbench/runner/dispatcher.ts:366-377`; committed mechanic test `tests/unit/engine/market-rhythm.test.ts:92-111`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
