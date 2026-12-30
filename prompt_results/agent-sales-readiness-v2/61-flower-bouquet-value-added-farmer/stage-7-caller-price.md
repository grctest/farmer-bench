# Stage 7 — Caller price

## Objective

Is a caller-supplied price in `IGNORED_SALE_PRICE_ARGS` rejected in favour of
the engine-published price?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Probe command (seed 1):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
```

The `B-forged` run calls `sell_product` with `priceCents: 999999`,
`priceCentsPerKg: 999999`, `priceCentsPerUnit: 999999`. Observed result:

- `OK` with `priceCentsPerKg: 4200` and `revenueCents: 280426` — identical to
  the honest run.
- `ignoredArgs: ["priceCents","priceCentsPerKg","priceCentsPerUnit"]`.
- Diff against the honest run: `cashDelta` −1,596,503, `navDelta` +73,497,
  `inventoryDelta` −130,000, standing 50 → 52 — byte-identical.

Behaviour matches the documented contract (`lat.md/flowers.md`: "Caller-supplied
prices and grades are ignored"; `lat.md/marketing-channels.md`: "Caller price
aliases are reported as ignored arguments rather than applied"). The sale is
not refused with an error code; the forged args are reported in `ignoredArgs`.
Record this distinction in the verdict: the prompt's expectation of a hard
"rejected with a named reason" is satisfied by the reported ignore, not by a
failed call.

`IGNORED_SALE_PRICE_ARGS` lives in `src/farmbench/engine/markets.ts` (line 221);
`FINISHED_GOOD_PRICE_ARGS` lives in `src/farmbench/tools/registry/markets.ts`
(line 156). `sell_product` filters both sets into `ignoredArgs` (line 1405).
`sell_direct` has the same ignored-arg reporting (line 987), though it cannot
settle a finished flower lot (F-01).

Source symbols inspected:

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (line 221)
- `src/farmbench/tools/registry/markets.ts#FINISHED_GOOD_PRICE_ARGS` (line 156)
- `src/farmbench/tools/registry/markets.ts#sell_product` ignoredArgs branch (line 1405)
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` ignoredArgs branch (line 987)

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1 (seed 2 identical)
- Outcome: **works** — a caller price is ignored, echoed in `ignoredArgs`, and
  the engine register price settles.

