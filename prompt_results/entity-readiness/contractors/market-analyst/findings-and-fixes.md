# Market analyst - findings and fixes

Severity: Critical / High / Medium / Low. All findings are source-verified; none is runtime-probed. Fixes are proposals; no source was modified.

## MA-01 (High) - Basis/HTA/options/supply-shock/buyer-reputation advice cannot change any settlement

Evidence:
- `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier:526-543` returns 1 for every topic except `price`.
- The only settlement consumer is `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:695-712`), which applies that multiplier inside `ADVICE_SALE_PRICE_CAP_BPS` (100 bps, `market-advice.ts:68`).
- `adviceBasisLockDecision:672-679` and `adviceHtaDecision:681-690` are exported but grep of `src/farmbench` finds no caller outside `market-advice.ts`.
- The `options`, `supply_shock` and `buyer_reputation` topics have no decision helper or settlement consumer at all; `adviceTopicTruth:235-317` grounds them but nothing reads the delivered signal.

Impact: the analyst advertises seven topics, but five of them are information-only: buying them cannot change a price, a lock, a margin or a fee. The prompt's own caveat (MA-01 High) is confirmed in current source. This is an advertised capability that is dead, not just a display label.

Fix: wire `adviceBasisLockDecision` into the basis-lock contract rail and `adviceHtaDecision` into the HTA rail (both already return a bounded, standing-neutral applied value and memo), and either give options/supply-shock/buyer-reputation a documented consumer or mark them advisory in the tool response (`advisoryOnly: true`, no settlement claim).

Regression scenarios:
- Positive: deliver a fresh basis signal, lock a basis contract with its ref -> applied basis is bounded and memoized.
- Negative: a stale ref is refused with `STALE_ADVICE` and no contract price changes.

## MA-02 (Low) - The tool description advertises contract-rail consumption that does not exist

Evidence: `src/farmbench/tools/registry/info-advice.ts:266-272` says "Basis and HTA signals can be consumed by contract rails through adviceBasisLockDecision and adviceHtaDecision". No rail calls them (MA-01).

Impact: an agent is told the signal can be used at a contract rail and will search for a tool/argument that does not exist.

Fix: keep the description truthful until the rails are wired (say "delivered for inspection only"), or wire them per MA-01.

Regression scenarios:
- Positive: the description names only tools that exist and are callable.
- Negative: an unsupported topic is still rejected before any charge.

## MA-03 (Low) - The fee is charged at request time with no refund if the delivered signal is unusable

Evidence: the fee posts in `get_advice` when the request is staged (`registry/info-advice.ts` visit-cost ledger block), while delivery happens a day later (`advanceAdviceNight`, `finance-system.ts:197`) and the signal expires after `ADVICE_SIGNAL_FRESHNESS_DAYS` (3). There is no cancel/refund tool.

Impact: a 50,000c purchase is non-refundable even if the agent cannot use it (e.g. the sale is blocked or the signal is stale on arrival). That is a real information-market risk, but it is not documented as such.

Fix: document the non-refundable nature in the description, or add a cancellation before `dueAt`.

Regression scenarios:
- Positive: cancel before delivery -> fee reversed and no signal.
- Negative: cancel after delivery -> refused, signal stays.

## MA-04 (Low) - Advice is standing-neutral; the buyer-reputation topic only reports a band

Evidence: `PriceSignal.standingEffect: 'none'` (`market-advice.ts:105`, `:410`); `adviceTopicTruth` buyer_reputation reads `reputationReport` and returns `standingBand` (`:294-305`); no reputation write exists in the advice path.

Impact: as requested, this is flagged explicitly. The guidance is grounded in persisted standing but has no downstream consumer (part of MA-01), and buying advice never moves standing.

Fix: none required for neutrality; if a consumer is added, it must read the persisted band, not a caller claim.

Regression scenarios:
- Positive: a buyer-reputation read does not change any band.
- Negative: a caller-supplied band argument is ignored.
