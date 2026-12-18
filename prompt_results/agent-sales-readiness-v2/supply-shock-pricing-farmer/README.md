# Supply-shock pricing — agent-readiness audit (re-run)

Lens: **input-side supply shocks re-quote fuel and fertilizer while output-commodity
shocks may be absent.** Persona: an AI agent playing one fixed-seed 365-day season
through the public tool surface (no live model provider), watching fuel/fertilizer
shocks, re-quoting input costs and adjusting what it sells and when.

**Verdict: NOT READY.** The input-side machinery is real when a shock exists: the
catalog rolls into the live system, records carry a category, magnitude and a
seeded duration, the multiplier re-quotes fertilizer and diesel in both the
quote read and the order path, and a shocked order settles a larger cash debit
and a supplier-standing move. But a 365-day season at the canonical fixed seed
`--seed 1` (the CLI default) rolls **no supply shock at all**, so the whole loop
is unexercised; rationing is bypassable through `refuel`; the fertilizer
rationing is a mathematical no-op once substitutes are listed; and the entire
sale side of the persona ("adjust which enterprises to sell and when") has no
shock input because the catalog and every sale authority are input-only.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Shocks and input quotes are readable, but nothing is active at seed 1 and only the fuel quote appears in the observation. |
| 2 | Shock rolling | [02-shock-rolling.md](02-shock-rolling.md) | `rollSupplyShocks` runs on the live `supplyShocks` tick, yet the --seed 1 lottery is empty for years 0–2. |
| 3 | Shock record | [03-shock-record.md](03-shock-record.md) | `createSupplyShockRecord` yields a typed, product-specific record with a seeded duration; `severity` is display-only. |
| 4 | Price multiplier | [04-price-multiplier.md](04-price-multiplier.md) | Inputs are re-quoted (fertilizer 1.8×, diesel 1.5×); no output commodity ever consults the shock table. |
| 5 | Rationing | [05-rationing.md](05-rationing.md) | Fuel rationing binds the order path, fertilizer rationing cancels itself out, and `refuel` bypasses rationing. |
| 6 | Input-market wiring | [06-input-market-wiring.md](06-input-market-wiring.md) | `SUPPLIER_PRICE_SHOCK_*` fire, but only the fuel supplier is flagged; the fertilizer supplier never shocks. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Input orders and crop sales both settle engine-derived prices and echo caller price keys; one generic key leaks. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | A shocked order lands in cash and supplier standing; the committed persona lens is a corn-price proxy, not a shock probe. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## What works, in one paragraph

`catalogSystemOptions` adds `createSupplyShockSystem` to every standard run
(`src/farmbench/engine/systems.ts#catalogSystemOptions`, consumed by
`src/farmbench/runner/dispatcher.ts#createSession`), and `advanceSupplyShocks`
expires records, rolls once per crop year, creates records, notices starts and
expiries, re-validates pending input/fuel deliveries and delays bridge-exposed
deliveries. `supplyShockPriceMultiplier` is consumed by the input quote
(`src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`), the
order path (`src/farmbench/engine/input-market.ts#placeInputOrder`), the shared
diesel quote (`src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`) and the
shock read context (`src/farmbench/engine/market-rhythm.ts#supplyShockReadContext`).

## What is broken or missing, in one paragraph

At `--seed 1` no shock rolls in year 0 (probed through `rollSupplyShocks` and
`advanceSupplyShocks`), and the same is true for the committed reference seeds
1–3; only 24 of seeds 1–100 see a year-0 shock. The hard/stress frequency
multiplier is dropped because `advanceSupplyShocks` reads the raw stored
`runConfig.shockFrequencyMultiplier` instead of `shockFrequencyMultiplierFor`.
The fertilizer shock's 75% cap plus a 50% substitute recovery clamps to 100%,
so it never rations. `refuel`'s yard restock prices the shock but delivers full
litres. Grid, parts and broadband shocks have no priced consumer at all. The
sale path never reads shocks, and the persona's committed counterfactual is
just a corn price transform.

## Evidence labels

- **source-verified** — read in this checkout; cites `file#symbol`.
- **runtime-probed** — executed here with fixed seeds through the same functions
  the dispatcher tools call (no tests, no model provider, no full-year replay).
- **committed-artifact** — read from a committed JSON/MD artifact.
- **doc-only** — stated by a `lat.md` document but not reached by code.

## Probe reproduction

All probes are short `bun -e` snippets (or a temp script) importing the engine
directly. Representative commands:

```sh
# empty lottery at the default seed
bun -e "import {rollSupplyShocks} from './src/farmbench/engine/supply-shocks.ts'; import {loadSupplyShockCatalog} from './src/farmbench/catalog/supply-shocks.ts'; const c=await loadSupplyShockCatalog(); console.log(rollSupplyShocks({seed:'1',definitions:c.shocks,yearIndex:0,day:1}))"

# difficulty multiplier dropped
# state = createRun({seed:'6'}) with runConfig.difficulty='hard' and no stored multiplier
# advanceSupplyShocks(...) -> []   vs   advanceSupplyShocks(..., frequencyMultiplier: 1.5) -> ['shock-fertilizer-spike']

# substitute recovery cancels the fertilizer cap
bun -e "import {rationedSupplyQuantity} from './src/farmbench/engine/supply-shocks.ts'; console.log(rationedSupplyQuantity({desiredQuantity:100,rationingPct:75,substitutes:['manure']}))"

# refuel bypasses rationing while order_input does not
# refuel {litres:1000} under a fuel shock -> delivery 1000 L
# order_input {product:'diesel',quantity:1000} -> PARTIAL_FILL 540 L
```

No `bun test`, golden test, or full 365-day engine replay was run; the operator
forbade it. The 365-day claims are derived from the deterministic annual draw
and the live system wiring, both cited above.
