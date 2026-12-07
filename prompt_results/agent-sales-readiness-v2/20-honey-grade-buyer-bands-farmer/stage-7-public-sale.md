# Stage 7 — Public sale

Question: call the honey sale tool; is the engine-derived quote used and are caller prices
rejected?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Handler | `registry-livestock-sales.ts#sellLivestockProduct` (401) | Honey product branch at 969-1035. | source-verified |
| Tool route | `market-channels.ts:924` | Livestock-product channel. | source-verified |
| Price rejection | `registry-livestock-sales.ts:435-447` | Price-like args → `INVALID_SALE`. | source-verified |
| Ignored args | `registry-livestock-sales.ts:411-433` | `honeyGrade`, `buyerStanding`, `deliveredContracts`, `residueViolations` etc. echoed as ignored. | source-verified |
| Quote | catalog base (`registry-livestock-sales.ts:1102-1109`) | State-derived multipliers only. | source-verified |

## Trace

The honey sale prices from catalog plus state-derived grade/standing/housing multipliers, rejects caller prices and ignores caller grade/standing claims.

## Verdict: Functional
