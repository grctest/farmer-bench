# Stage 1 - Orientation

Trace `get_input_market`, `get_observation`, and machinery/fuel reads: are current quotes, macro signals, stock, tank reserves, incoming deliveries, and shock warnings visible before buying?

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_input_market` (`src/farmbench/tools/registry/markets.ts:1995-2065`, phase `*`); machinery/fuel status through `get_machinery_status` and the fuel alert readout (`src/farmbench/engine/machinery.ts:1525-1554`); observation through `buildObservation`. |
| Reachable | Pure reads. |
| Executed | Quotes come from `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (`market-input-quote.ts:65-229`); yard diesel is summed from inventory diesel lots and inbound fuel from `fuel_delivery` rows (`src/farmbench/tools/registry/machinery-logistics.ts:1221-1232`). |
| Effective | Per product: unit price after shock/macro/standing, shock and strike flags, rationing, substitutes, bulk tiers, `capUnits`, `onHand`, `inTransit`, ETA (`market-input-quote.ts:195-228`). Macro readout via `src/farmbench/engine/input-market.ts#macroCouplingReadout` (`input-market.ts:69-86`). |
| Observable | Shock ids, `activeShocks`, market rhythm/events, and fuel reserve alerts (`FUEL_RESERVE_LOW`) with usable litres above the 5 L floor (`machinery.ts:1460-1553`). |
| Recoverable | Declared filters the handler ignores are echoed in `ignoredArgs`; unknown products never crash the read. |

## Trace

- `get_input_market` -> catalog quotes + shocks + market status + input extras (in-transit prepaid cents, seed-shortage alerts; `src/farmbench/engine/input-market.ts:1140-1144`, `:1550-1570`).
- Tank reserves: machine tank, 5 L reserve, usable litres and low-reserve alert code.
- Incoming deliveries: `inTransit` and earliest ETA from scheduled rows.
- Shock warnings: `shockIds`, `rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied`.
- Hidden state: none needed to decide a purchase; the seeded flags are previewed with the same draw keys the mutation uses.
