# Prompt: The forward HTA min-price farmer

Audit report for `prompts/sales-prompts/34-forward-hta-min-price-farmer.md`, re-derived from the current tree and a fixed-seed `--seed 1` dispatcher probe on 2026-12-29.

## Verdict (post-implementation, 2026-12-31)

**Agent-ready — all findings are implemented and verified.**

The gaps flagged by the 2026-12-29 audit are closed: `get_market_offers` publishes
the four variants, the fee-band menu (with the minimum-price notional cap) and the
forward premium basis; `get_contract_terms` returns a top-level fee band menu
even with zero contracts; the `Observation.sales.contracts` slice now appears as
soon as a contract exists; the contract-delivery deadline points at
`get_contract_terms` and signing emits an auto-settle notice; the minimum-price
fee reports its capped effective charge; settlement rows and receipts disclose the
standing multiplier, signing fees and shortfall buyback components; over-severe
moisture lots under a contract spec are excused, not shortfall; the default
notice distinguishes cash from payable; the `evening` slot is reachable wherever
a channel advertises it; and the buyer-default collection path is already reachable
through delivery-window misses. See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) for files, symbols and evidence.

## Audit verdict (2026-12-29, preserved)

**Conditionally agent-ready — mechanics are live and economically real, but discovery is incomplete.**

- The four-variant forward loop (locked / spot / spread / floor) signs, prices, gates, settles and posts real cash through the public tool surface.
- The suspected "advisory-only HTA/fee seam" is **not** advisory: `priceHtaContract`, `FORWARD_PREMIUM_BPS`, `MIN_PRICE_FEE_BPS` and `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` are all on a live settlement path and move cash in the seed-1 probe.
- The agent cannot *see* the four variants, their fee bands or its open contracts before it commits: `get_market_offers` exposes only the plain forward quote, and the `Observation.contracts` slice is gated by a counter that nothing ever increments.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors resolved | 8/8 (0 missing) |
| Cited `lat.md` anchors | 3/3 resolved |
| Live caller chain for every prompt-named helper | yes (see [verification.md](verification.md)) |
| Fixed-seed `--seed 1` dispatcher probe | executed, 1,460 ticks (365 days), 0 harness errors |
| Contract variants signed and settled | forward, hta, basis, min_price, deferred_pay — all real postings |
| Caller price attempt | rejected (`VALIDATION_ERROR`) |
| Moisture-gated delivery | 400 bu rejected at gate, 0 shortfall, 0 revenue |
| Shortfall buyback | 400 bu short, 465,600c charged |
| Value landed in cash/NAV/standing | cash 10,696,688c, NAV 23,053,058c, buyer standing 50 → 60 |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-signing.md](02-signing.md)
- [03-fees.md](03-fees.md)
- [04-variant-pricing.md](04-variant-pricing.md)
- [05-moisture-gates.md](05-moisture-gates.md)
- [06-settlement.md](06-settlement.md)
- [07-shortfall.md](07-shortfall.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Probe artifacts: [run/probe-forward-hta.ts](run/probe-forward-hta.ts) and [run/probe-forward-hta.output.txt](run/probe-forward-hta.output.txt). Post-implementation re-run: [run/probe-forward-hta-impl.ts](run/probe-forward-hta-impl.ts).

## Evidence classes

- `runtime-probed` — observed in the fixed-seed `--seed 1` dispatcher probe (`bun prompt_results/agent-sales-readiness-v2/34-forward-hta-min-price-farmer/run/probe-forward-hta.ts`).
- `source-verified` — resolved against the current `src/` tree, with live-caller chain checked.
- `documented` — stated in `lat.md` / `README.md`.

## Method

- 365-day season on seed `1`. The clock is advanced through the engine's real `markets` tick system (`createMarketSystem`, the only caller of `settleDueForwardContracts`); every agent action and read goes through `invokeTool` / the public dispatcher.
- Inventory lots are injected on each delivery day so storage decay does not contaminate the contract-side price/grade/moisture observation.
- Current source anchors were checked for file presence, symbol presence, export status and live callers across `src/`.
