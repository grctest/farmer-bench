# 119 — Supplier-standing shock-hedger farmer (agent-readiness-v6)

Persona: agent managing input-supplier standing through rationing shocks, clearing
supplier holds and substituting scarce inputs without inflating quantity or price.
Fixed probe config (recorded, **not runtime-probed**): seed `7`, single ruleset,
standard opening state, horizon 365 days (yearIndex 0). All material claims are
**source-verified** unless labelled historical.

## Verdict

- **Technical: PARTIALLY FUNCTIONAL.** Quote → order → scheduled delivery → inventory
  is wired end-to-end (incl. Night/market-tick shock advance and morning delivery),
  and hold-clearing is fee-gated. The quote lies about quantity and price (SUP-01),
  substitution is phantom (SUP-05), and holds do not block ordering (SUP-02).
- **Economic: WEAK.** Neutral standing already cuts fillable quantity 10% versus the
  quote; standing can be ground by place/cancel cycles (SUP-03); a rational agent
  must discount every published quote and treat substitute recovery as free extra
  units of the scarce product itself.
- **Overall: FAIL (conditional)** — the strategy is operable but its core signals
  (quote availability/price, hold meaning, substitution) do not mean what they
  advertise. Top findings: SUP-01 (Medium, still-open, extended to price), SUP-02/SUP-03/
  SUP-05 (Medium).

## Index

- [01-standing.md](01-standing.md) — Stage 1 Standing
- [02-shock.md](02-shock.md) — Stage 2 Shock
- [03-hold.md](03-hold.md) — Stage 3 Hold
- [04-substitution.md](04-substitution.md) — Stage 4 Substitution
- [05-expiry.md](05-expiry.md) — Stage 5 Expiry
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Still-open item carried from the prompt

SUP-01 (Medium): `inputMarketQuote` advertises 100% of the category cap while
`placeInputOrder` applies 0.8 + 0.2 × standing and the persisted stock cap. Re-verified
at current owners and extended: the quote also omits the standing price multiplier and
the seeded strike/price-shock draws. Prompt-resolved items (shock helpers live,
standard-run shocks enabled, hold/clear tools, expiry) were re-opened and not
re-reported except where the trace found adjacent defects (SUP-06 hard/stress).
