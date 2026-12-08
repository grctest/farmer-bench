# Stage 5 - Sale resolution

Trace `resolveCertificationSale`; is the premium actually paid through the public tool?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Definition | resolves premium + runs seeded audit | `src/farmbench/engine/certifications.ts:965-1094` |
| Livestock product sale | called | `src/farmbench/tools/livestock/registry-livestock-sales.ts:800-810` | source-verified |
| Elevator/logistics | called | `src/farmbench/tools/registry/logistics.ts:1810-1827` | source-verified |
| Specialty contract | called | `src/farmbench/tools/registry/markets-specialty.ts:1753-1773` | source-verified |
| Market channels | called | `src/farmbench/tools/registry/market-channels.ts:1082`, `:1236` | source-verified |
| Spot grain sale | called | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:385-398` | source-verified |
| Forage sale | called | `src/farmbench/tools/registry/markets.ts:785-796` | source-verified |

## Trace

Every major public sale outlet resolves the certification premium before pricing and carries
the returned state forward. The premium is therefore part of the transaction, not a side readout.
There are six resolver call sites, not five (the forage sale at `markets.ts:785` is the sixth).

## Verdict

Fully functional.
