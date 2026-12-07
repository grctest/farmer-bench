# Gate 8 — Valued and refused correctly

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]`, `[[src/farmbench/engine/drying.ts#mycotoxinRiskIndex]]`, `[[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]` |
| Persisted state | lot grade/quality/value; equipment condition/hours |
| Evidence class | source-verified (helpers) / unverified (all outlets) |

Assessment: lot price consumes grade/quality and mycotoxin risk exists; equipment
sale consumes condition. I did not verify that every outlet (donation, feed,
salvage, collateral) consumes the same lot-quality gate.
