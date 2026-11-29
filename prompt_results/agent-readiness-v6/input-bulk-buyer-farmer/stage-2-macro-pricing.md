# Stage 2: Macro pricing — input-bulk-buyer-farmer

## Stage verdict

Partially functional (Medium IB-04)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Quote tool + catalog prices | source-verified |
| Reachable | Catalog/price index prerequisites | source-verified |
| Executed | `macroAdjustedUnitPriceCents` in quote + order | source-verified |
| Effective | Commodity leg live; energy leg dead (IB-04) | source-verified |
| Observable | One quote shared by reads/mutations | source-verified |
| Settled | Quote-derived cash posting | source-verified |
| Repeatable | Deterministic macro move | source-verified |

## Trace (source-verified)

Catalog base prices, commodity-index coupling and supplier tiers produce one honest quote shared by reads and mutations. The energy coefficient in `MACRO_COUPLING_BETAS` has no caller passing `energyMovePct` (IB-04), so the energy leg is inert.

## Positive path

A commodity move changes the quoted price by the published beta.

## Negative / guard path

A zero energy move leaves the quote unchanged regardless of energy index.

## Exact source symbols

- `engine/input-market.ts#MACRO_COUPLING_BETAS#macroAdjustedUnitPriceCents`
- `engine/machinery.ts#dieselQuoteCentsPerL`

## Stage finding

**IB-04 (Medium):** dead energy beta.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
