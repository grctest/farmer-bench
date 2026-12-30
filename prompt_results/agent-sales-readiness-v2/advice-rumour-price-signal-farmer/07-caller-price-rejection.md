# 07 — Caller-price rejection: is a caller-supplied signal price rejected?

**Requirement:** a caller-supplied signal price must be rejected in favour of the engine-derived quote, and the cap must be server-owned.

## What works (runtime-probed, seed 1)

### Caller price is refused before any state change

`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` checks `attemptedSpotPriceArgs(input)` against `IGNORED_SALE_PRICE_ARGS` (from `src/farmbench/engine/markets.ts`) and returns `INVALID_SALE / CALLER_PRICING_IGNORED` before quoting or ledger work.

Probe: `sell_spot {crop:'corn', quantity:10, priceCentsPerUnit:999999}` returned:

```
INVALID_SALE  rejectionCode: CALLER_PRICING_IGNORED  ignoredArgs: ['priceCentsPerUnit']  field: priceCentsPerUnit  reason: 'spot price is engine-controlled'
```

Evidence: `probes/probe-signal-to-sale.seed1.out` (`CALLER_PRICE`). The same list covers `price`, `priceCents`, `price_cents`, `price_per_unit`, `salePriceCents`, `valueCents`, `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents`, etc. The provider-facing schema also filters these keys out of the sell surface (`src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` / `fallbackArgKeysFor`).

### The cap is server-owned

- `adviceSalePriceMultiplier` calls `adviceBoundedMultiplier(value, enginePrice, signal.capBps)` and clamps the cap with `Math.min(ADVICE_SALE_PRICE_CAP_BPS, ...)`. A persisted signal cannot widen it.
- `get_advice` reports the server constant `capBps: 100` in the guide, the read response and the delivered signal; `get_advice` ignores caller-supplied `capBps`/`accuracy` fields (source-verified; also covered by `tests/market-advice-settlement.test.ts`).
- The `sell_spot` handler computes `effectivePrice = baseEffectivePrice * advicePriceMultiplier(signal, engine quote)`; no caller number reaches the quote.

### Bad signal references are also refused

- Unknown ref → `NOT_FOUND` (`rawCode: UNKNOWN_ID`) on `sell_spot`: `probes/probe-signal-to-sale.seed1.out` (`UNKNOWN_SIGNAL`).
- Price signal for a different crop → `INVALID_SALE / ADVICE_SUBJECT_MISMATCH` with `enablingTool: 'get_advice'`: `probes/probe-signal-to-sale.seed1.out` (`WRONG_CROP_SIGNAL`).
- Signal past its expiry → `STALE_ADVICE` at day 9 evening: `probes/probe-signal-to-sale.seed1.out` (`STALE_SIGNAL`).

## What is broken or missing

No caller-price defect found. The engine quote is the only settlement authority and the advice multiplier is bounded by a server constant.

## Verdict for this stage

**Works.**
