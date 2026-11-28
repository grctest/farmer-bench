# Stage 2 — Discovery and interaction

## Claim under audit

Can an agent discover the input purchase interaction and place an order through a provider-visible public tool with an exact schema and live handler?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/markets.ts#get_input_market:1453` | source-verified | read of catalog-priced quotes, stock, ETAs, supplier tiers, shock rationing |
| `engine/input-market.ts#placeInputOrder` | source-verified | live purchase handler; standing factor at `:622-628`, service fee at `:737` |
| `engine/input-market.ts:392-411` | source-verified | cancellation docks standing once with a marker |
| `tools/registry.ts#providerVisibleTools/#availableToolsForState/#exportToolSchemas` | source-verified | `:736-737,714,802` |
| `runner/dispatcher.ts#invokeTool` / `tool-validation.ts#validateToolArgs` | source-verified | `dispatcher.ts:835,1221`; `tool-validation.ts:39` |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_input_market`, input purchase actions | markets domain, provider-visible | arg normalization | n/a | n/a | n/a | n/a | `markets.ts:1453`, `tools/registry/inputs.ts` | source-verified |
| Reachable | stock caps, persisted stock, supplier strike | `availableToolsForState` | `STOCK_OUT` / partial fill before mutation | scheduled ETA delivery | `state.extendedSystems.inputMarket` | ETA notices | prepaid-expense posting | `input-market.ts:609-644` | source-verified |
| Executed | place order | dispatcher route | debits cash/credit prepaid; credits standing once | Night ETA receipt | `state.ledger`, `state.reputation` | order data | single standing credit | `input-market.ts:380-414,915` | source-verified |

Caller-supplied `supplierStockUnits` is ignored (`:618-619`); stock is state/catalog-derived.

## Verdict

**Fully functional (source)** for exposure/reach/execution. Attribution gap is I-01. Runtime not re-probed.

## Regression scenarios

Positive: a seeded order returns a filled quantity and a dated ETA with one standing credit. Negative: an above-cap order is capped without minting stock; test must fail if fill exceeds cap.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
