# 03 — Basis rejection: is a caller-supplied basis ignored in favour of the engine quote?

## Verdict

**Mostly works, one gap.** `settle_elevator` rejects caller `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` (echoed in `ignoredArgs`, engine quote used). `get_elevator_matrix` rejects a caller basis with a generic schema error. **`sell_spot` silently ignores** caller `basisCentsPerBu` and `priceCentsPerBu` and still returns `OK` — only the exact key `priceCents` triggers `CALLER_PRICING_IGNORED`.

- Evidence class: `runtime-probed` (`run/probe-basis.out.json`); `source-verified` for the argument lists and pricing authority.

## `settle_elevator` — clear rejection

`settle_elevator` reads `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` for compatibility but settles from `destinationRealizedPriceCents` + `settledLotPriceCents` and echoes the attempted marks:

```json
"settleWithCallerMarks": {
  "code": "OK",
  "data": {
    "ignoredArgs": ["priceCentsPerBu", "basisCentsPerBu", "premiumCentsPerBu"],
    "basisCentsPerBu": 0,
    "premiumCentsPerBu": 0,
    "realizedPriceCentsPerBu": 460,
    "settlementCents": 230000
  },
  "cashDeltaCents": 230000
}
```

(500 bu corn, `valueCents: 250000`, dest `spot_elevator`; passing `basisCentsPerBu: 999`, `premiumCentsPerBu: 999`, `priceCentsPerBu: 99999` moved no price.)

## `get_elevator_matrix` — schema rejection

Passing `basisCentsPerBu` is not in the tool's hand-written schema (`additionalProperties: false`), so dispatch returns a generic error rather than a labelled pricing rejection:

```json
"matrixWithCallerBasis": {
  "code": "VALIDATION_ERROR",
  "data": { "tool": "get_elevator_matrix", "issues": [{"path": "", "message": "must NOT have additional properties"}] }
}
```

## `sell_spot` — silent ignore (defect)

`attemptedSpotPriceArgs` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:98`) filters the caller input against `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`), which contains `priceCents`, `price`, `priceCentsPerUnit`, `salePriceCents`, `valueCents`, `premiumCents`, … but **not** `priceCentsPerBu`, `basisCentsPerBu` or `premiumCentsPerBu`.

Probe (`probe-basis.out.json`):

```json
"spotWithKnownPriceArg": { "code": "INVALID_SALE",
  "data": {"ignoredArgs": ["priceCents"], "rejectionCode": "CALLER_PRICING_IGNORED"} },
"spotWithCallerPrice":  { "code": "OK", "data": {"effectivePriceCentsPerUnit": 460} },
"spotWithCallerBasis":  { "code": "OK", "data": {"effectivePriceCentsPerUnit": 460} }
```

So a caller can pass the bushel-natural `priceCentsPerBu: 99999` or `basisCentsPerBu: 999` and get a silent `OK` at the engine quote, with no `ignoredArgs` echo. The cash is safe (the engine quote is used), but the "clear rejection" an agent needs to learn the rail is missing.

## Engine basis is thin

`deriveBuyerTerms` (`src/farmbench/tools/registry/logistics.ts:405`) derives basis only from `state.extendedSystems.marketSalePaths.counterpartyStanding[channel.id]`:

```ts
const basis = typeof score === 'number' && Number.isFinite(score)
  ? Math.round((score - 70) * BUYER_BASIS_CENTS_PER_STANDING_POINT) // 2c/pt
  : 0;
```

There is no catalog regional basis for elevator buyers (only standing-derived). At opening the map is empty, so every ranked buyer has `basisCentsPerBu: 0` (confirmed in all probes). The docs describe "engine basis and freight" choosing the destination; freight is real, basis is effectively a standing adjustment.

## Fix

- Add `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` (and snake_case variants) to `IGNORED_SALE_PRICE_ARGS` in `src/farmbench/engine/markets.ts`, or explicitly reject them in `sell_spot` with `CALLER_PRICING_IGNORED` and `ignoredArgs`.
- Add a catalog or market-state basis quote per elevator buyer (e.g. a `basis_cents_per_bu` field in `markets.json` channels / receiving bands) and fold it into `deriveBuyerTerms` so ranking has a real engine basis independent of sale history.
- In `get_elevator_matrix`, return a domain code (`CALLER_PRICING_IGNORED`) instead of a generic `VALIDATION_ERROR` when a pricing argument is supplied.
