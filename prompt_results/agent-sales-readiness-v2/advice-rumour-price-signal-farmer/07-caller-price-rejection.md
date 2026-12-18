# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied signal price rejected in favour of the
engine-derived quote?

**Verdict: WORKS.** The caller can name a persisted signal reference but cannot
supply its value, band or multiplier, and every sale price is engine-derived.

## What the docs promise

`lat.md/marketing-channels.md`: `sell_spot` passes only the reference, rejects
`UNKNOWN_ID`/`STALE_ADVICE` before any cash moves, and echoes the applied signal in
the ledger memo. `lat.md/crops.md` (Engine-authoritative settlement):
`sellSpotLot` validates against the engine quote and an anti-mint check clamps
caller prices unless the caller marks them state-derived.

## The code paths

### `sell_spot` rejects price arguments outright

`src/farmbench/tools/registry/markets-tool-sell-spot.ts:249–261`:

```
const ignoredPriceArgs = attemptedSpotPriceArgs(input);
if (ignoredPriceArgs.length > 0) {
  return { state, code: 'INVALID_SALE',
    data: { rejectionCode: 'CALLER_PRICING_IGNORED', ignoredArgs, ... } };
}
```

`attemptedSpotPriceArgs` filters `IGNORED_SALE_PRICE_ARGS`
(`src/farmbench/engine/markets.ts:221–236`: `priceCents`, `price`, `price_cents`,
`priceCentsPerUnit`, `salePriceCents`, `valueCents`, `premiumCents`,
`underlyingPriceCents`, …). The provider schema also filters these keys
(`src/farmbench/tools/input-schema-fallbacks.ts:752–762, 1401–1420`), except for the
tools in `PRICE_ARGS_USED_BY_TOOL` (`place_limit_order`, `make_negotiation_offer`,
…).

### The reference is resolved from persisted state only

`#adviceSaleDecision` (`market-advice.ts:485–508`) looks the ref up in
`deliveredSignals` (or the legacy `lastPriceSignal`), refuses a missing one with
`UNKNOWN_ID`, and refuses an expired one with `STALE_ADVICE` via
`#adviceSignalFresh`. `sell_spot` returns that code before pricing
(`markets-tool-sell-spot.ts:162–172`). A price signal whose `subjectId` is not the
sold crop is refused with `ADVICE_SUBJECT_MISMATCH`
(`markets-tool-sell-spot.ts:173–193`).

### The engine quote settles

`sellSpotLot` (`markets.ts:932–1138`) resolves the authoritative lot quote and
only honours the caller price when `priceIsStateDerived` is true:

```
const settlementPriceCents =
  effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived
    ? authoritativePriceCents
    : priceCentsPerUnit;                                     (markets.ts:1036–1039)
```

`sell_spot` passes `true` only after building the price from the canonical lot
quote plus the bounded advice stage (`markets-tool-sell-spot.ts:781–784`). A raw
caller price never reaches that branch because it was rejected earlier.

### Contract rails

- `sign_marketing_contract` refuses a caller basis together with a `signalRef`
  and resolves the basis through `#adviceBasisLockDecision`
  (`src/farmbench/tools/registry/markets.ts:523–567, 622–626`).
- `price_hta` has no caller price argument at all; it either locks the spot or a
  bounded signal value (`src/farmbench/engine/marketing-contracts.ts:726–829`).
- `settle_elevator`'s lot path ignores and echoes caller `priceCentsPerBu`,
  `basisCentsPerBu` and `premiumCentsPerBu`
  (`src/farmbench/tools/registry/logistics.ts:1592–1594, 2108–2111`). The
  no-lot legacy calculator returns `PREVIEW_ONLY` and posts nothing
  (`logistics.ts:1416–1431`).

## What works

- No caller value, band or multiplier is accepted on any advice-led rail.
- Stale, unknown and wrong-subject references fail before state changes.
- The applied signal is visible in the result (`advicePriceMultiplier`, `capBps`)
  and in the ledger memo.

## What is broken or missing for an AI agent

- `price_hta`'s `signalRef` is not advertised, so the rail's rejection logic is
  only reachable by guessing (see stage 5).
- The `sell_spot` subject gate applies only to `price` signals; a basis or HTA
  signal is accepted with no effect.

## Fixes

- Expose `signalRef` on `price_hta`.
- Reject non-price signals at `sell_spot` with a named `WRONG_TOPIC` instead of
  accepting them as a no-op.

Related findings: F4, F10.
