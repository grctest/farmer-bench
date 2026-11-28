# Stage 1: Orientation — input bulk-buyer farmer

## Stage verdict

Fully functional (source-verified) for reads; shock warnings regime-gated (IB-01).

## Scope

`get_input_market`, `get_observation`, machinery/fuel reads: quotes, macro signals, stock, tank reserves, incoming deliveries and shock warnings before buying.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Market/observation/machinery reads are registrations | source-verified |
| Reachable | No hidden prerequisite for reads | source-verified |
| Executed | `buildObservation` and quote reads project stock/tank/quotes | source-verified |
| Effective | Quotes derived from catalog + state | source-verified |
| Observable | Stock, tank reserve and ETA published | source-verified |
| Settled | Read-only | source-verified |
| Repeatable | Stable | source-verified |

## Positive path

An agent reads current quotes, macro signals, stock and tank reserve before a purchase.

## Negative / guard path

**IB-01:** in `standard`, shock warnings never appear because the shock system is not created.

## Exact source citations

- src/farmbench/tools/registry/market-input-quote.ts#marketInputQuoteToolEntries; src/farmbench/tools/registry/machinery-logistics.ts
- src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/systems.ts#catalogSystemOptions

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
