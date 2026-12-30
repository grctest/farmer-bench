# Findings and fixes

Severity-ranked, re-derived 2026-12-28 from the current tree for
`prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md`.
Every finding cites either a source symbol with its live-caller chain or a
fixed-seed `--seed 1` probe result (full outputs in
[verification.md](verification.md)).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | **Cash bid and weight advice are advisory-only and cannot feed settlement evidence.** `cashBidCents` / `weightClassAdvice` (`src/farmbench/engine/market-rhythm.ts`) are called only by `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts` → `registry.ts:141` → dispatcher). Neither writes `extendedSystems.infoNetwork`, so the only `signalRef` accepted by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` → `src/farmbench/engine/market-advice.ts#adviceSaleDecision`) cannot reference a bid. Probe: seed 1 `manage_markets action=bid lot_id=L-PROBE-CORN-1` returned `bidCents:466` while `sell_spot` settled at the 460c engine quote and ignored the bid. | Persist a bounded bid record (year/day/crop/quote) and return a `signalRef` that `adviceSaleDecision` resolves (cap via `ADVICE_SALE_PRICE_CAP_BPS`); add `signalPersisted:false, settlementBasis:'spotQuote'` to the bid payload until then. |
| F-02 | High | **A "cash bid" can exceed the settleable quote.** `src/farmbench/engine/market-rhythm.ts#cashBidCents` draws `0.98 + cadence*0.04` symmetrically, so at seed 1 day 1 unbound corn is 468 vs close 460 (+8), and lot-bound is 466 vs 460 (+6). Both responses set `enablingTool:'sell_spot'`. An agent that sells on a positive `spreadCentsPerUnit` will receive less than the print. | Clamp the bid to the settleable quote (`Math.min(spot, noisy)`) or rename it `indicativePriceCents` and label `settlementBasis:'spotQuote'`; update the "cash bids ... bounded around spot" test in `tests/unit/engine/market-rhythm.test.ts`. |
| F-03 | Medium | **Neither signal is in `get_observation`.** `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` never call `cashBidCents`/`weightClassAdvice` (zero references). Probe: seed 1 `get_observation.sales` keys are `[saleableLots, gradeDiscountLadder, assetSales, elevator]`, no bid or weight advice; `OBS_HAS_BID=false`. An agent that does not discover `manage_markets` never sees the signals. | Add `cashBidCents`/`bidBasis` to each `saleableLots` row (or a `marketSignals` slice with `enablingTool:'manage_markets'`); add herd weight advice to the livestock observation for cattle/hog; surface `marketRhythmStatus` in the observation. |
| F-04 | Medium | **Weight recommendation uses a cull quote while the primary enabling tool is processing.** `src/farmbench/tools/registry/market-rhythm.ts` attaches `recommendation.grossProceedsCents` from `cullQuoteForHerd` and sets `enablingTool:'send_to_processing'`. Probe at seed 1 with a 10-head 700 kg feedlot herd: recommendation `2,592,800c`; `send_to_processing` returned `payoutCents:1,464,040` (~77% lower). | Make the recommendation outlet-specific: compute the processing payout for `send_to_processing` and the cull quote for `cull_livestock`, publishing both with their own `enablingTool`; or align `enablingTool` with the quote used. |
| F-05 | Medium | **Species-only weight advice is ungrounded.** `manage_markets action=weight` accepts caller `weightKg` with no herd (`src/farmbench/tools/registry/market-rhythm.ts`), returning `advice:'sell'` for invented weights (probe: `species:'cattle', weight_kg:700` → `sell`; default farm has only a `layer` flock, `H-001`, which is rejected on the herd path). | Require `herdId` for `advice:'sell'`, or add `grounded:false` and suppress the recommendation/outlet block when `weightSource === 'caller-weight'`. |
| F-06 | Low | **`place_limit_order` defaults `expiresDay` to today, so an order silently expires the same Night.** `resolveLimitExpiry` (`src/farmbench/tools/registry/markets.ts:333`) defaults to `clock.day`; the probe with no `expiresDay` produced `dueDay:1` and `NOTICE-LIMIT-EXPIRED-SCHED-0-1-0001` after one Night. The description only says "unfilled orders expire on their due day". | Default to a short horizon (e.g. `clock.day + 7`) or state the same-day default in the description and echo a `warning` when `dueDay === clock.day`. |
| F-07 | Low | **`manage_markets` is missing from the provider fallback schema.** `manage_markets` is absent from `src/farmbench/tools/input-schema-fallbacks.json` and `TOOL_ARG_KEYS_BY_NAME`, so `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts`) returns the global migration union (dozens of unrelated keys, `species` as `{not:null}`, no canonical `lotId`/`herdId`/`weightKg`). It works via alias normalisation but is not a clean provider surface. | Register the handler keys in the fallback table and add an explicit `inputSchema` with `action` enum `['enable','calendar','bid','weight']` plus `crop`, `lot_id`/`lotId`, `species`, `herd_id`/`herdId`, `weight_kg`/`weightKg`. |
| F-08 | Low | **Bid changes per phase while `sell_spot` is evening-only.** `cashBidCents` keys the draw on `yearIndex`, `day` and `phase` (`src/farmbench/engine/market-rhythm.ts`); `sell_spot` is `phase:'E'` (`markets-tool-sell-spot.ts`). Probe: seed 1 bid at day 1 morning 468; the EV bid is a different draw. | Key the bid to `yearIndex/day` only, or publish both a stable daily bid and an evening execution quote so the morning read is comparable to the evening fill. |
| F-09 | Info | **`createSession` pre-enables market rhythm.** `createSession` (`src/farmbench/runner/dispatcher.ts`) calls `enableMarketRhythm`, so `manage_markets action=calendar` already reports `enabled:true` before `action=enable`; the tool's "opt into scheduled report days" wording is misleading. Probe: seed 1 calendar before `enable` returned `enabled:true`. | Either do not stamp in `createSession` unless the run opts in, or expose `marketRhythmEnabledBy` in the `calendar` response and update the description. |

## Regression coverage

Each fix should ship with a positive and a negative test:

- `tests/unit/engine/market-rhythm.test.ts` — bid bounds/clamp, signalRef
  resolution, ungrounded weight refusal, provider schema action enum.
- `tests/unit/v6-markets-storage.test.ts` and
  `tests/unit/engine/enh-wave-d-market-notices-compliance.test.ts` — limit
  expiry default, fill at engine quote, replay idempotency.
- `tests/unit/observation-completeness-sales.test.ts` — market-signal
  presence in `get_observation`.

## Not findings (verified working)

- `sell_spot` rejects caller price args (`CALLER_PRICING_IGNORED`) and uses
  `spotQuoteForLot`.
- `settleLimitOrdersNight` is a live Night executor wired at
  `market-system.ts:577`, posts a balanced ledger, applies friction and
  updates buyer standing.
- `saleableLots` and `buyerStanding` are published with enabling tools before
  a sale.
- `weightClassAdvice` is genuinely state-dependent (wait/finish/sell) and
  uses `COHORT_MARKET_WEIGHT_KG` targets.
- `marketRhythmStatus` reads the persisted seam rather than a default.
