# 07 — Caller-price rejection (prompt §3.7)

Question: is a caller-supplied signal price rejected in favour of the
engine-derived quote? **Evidence: source-verified.**

- Signal forgery: `sell_spot` resolves `signalRef` **before** standing/
  lien/price gates and before any cash movement
  (`markets-tool-sell-spot.ts:149-167`): unknown ref → `UNKNOWN_ID`, expired
  → `STALE_ADVICE` (`engine/market-advice.ts:470-479` checks persisted
  `deliveredSignals`/`lastPriceSignal` + `advanceAdviceNight` freshness).
  The caller supplies only the reference string; value, noise, fidelity and
  cap are server-owned (`capBps` clamped to ≤100 in
  `adviceBoundedMultiplier:521-526` even if a persisted signal claimed more).
- Caller sale price: listed aliases → `INVALID_SALE` /
  `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:223-235`); schema
  filter `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:325`);
  `validateToolArgs` pre-invoke (`runner/tool-validation.ts:106`). Engine
  backstop caps >2× quote (`engine/markets.ts:872`).
- Advice purchase: truth/noise are engine-derived (`info-advice.ts:489-568`);
  extra args such as a caller `value`/`noise`/`accuracy` are not read by the
  handler and the closed schema (`:246-270`, `additionalProperties:false`)
  rejects them at validation. `get_advice` readback returns stored signal
  fields only (`:314-337`).
- HTA rail: same pattern — `priceHtaContract` fails closed on
  unknown/stale/wrong-topic refs before writing the contract
  (`marketing-contracts.ts:748-755`).

**Verdict.** Pass. No path lets a caller set the signal value, the drift, or
the settled price; the only caller-controlled quantity is *which* persisted
signal (if any) to reference, and stale/forged references abort the sale
rather than silently pricing at spot (HTA absent-ref is the documented
byte-identical exception).
