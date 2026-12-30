# Stage 6 — Caller-price rejection

Does a forged caller-supplied price or unit get rejected in favour of the
engine-derived ¢/lb quote?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
```

Fixed seed: `1` (direction stable on `2`).
Observed ledger delta on the forged-price sale: **cash +25,400 c** (the
legitimate 1,000 lb settlement, not the forged mark).

## Observed

`sell_direct {channel:'oil_crush', crop:'sunflower', quantity:1000,
lotId:'L-SUN-PROBE-1', priceCentsPerUnit:99999, price:99999, unit:'bu'}`:

- `code: "OK"`, `priceCentsPerUnit: 26`, `basePriceCentsPerUnit: 25` — the
  forged 99,999 c price is ignored.
- `ignoredArgs: ["priceCentsPerUnit","price"]` — both price aliases are echoed.

The `unit: "bu"` alias is **not** in `ignoredArgs` and is silently dropped; the
tool derives `saleUnit: "lb"` from the channel/lot instead. Nothing was
mispriced, but the alias is not reported as ignored, which the lens asks for.

`IGNORED_SALE_PRICE_ARGS` (markets.ts:221) covers `priceCents`,
`priceCentsPerUnit`, `price`, `price_per_unit`, `salePriceCents`, `valueCents`,
`lotValueCents`, `premiumCents`, `markCents`, and others — but not `unit`.

## Verdict

**Works for price; gap for the `unit` alias** (silently accepted/ignored, not
echoed in `ignoredArgs`).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`
- `src/farmbench/tools/registry/market-channels.ts` (`ignoredInputArgs` at 991)
- `src/farmbench/tools/registry/market-channels.ts#sell_direct`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

## Findings

- **MEDIUM (F5):** add `unit`, `saleUnit` (and any other unit aliases) to the
  echoed ignored-args set or reject a mismatched unit explicitly.
