# Stage 8 - Failure modes and recovery

## Evidence matrix

| Failure | Outcome | Source | Non-destructive / recoverable |
|---|---|---|---|
| Invalid terms | `VALIDATION_ERROR`, no record | `marketing-contracts.ts:413-439` | yes |
| Capacity exceeded | `CAPACITY_EXCEEDED`, no record | `marketing-contracts.ts:451-464` | yes |
| Blacklisted buyer at signing | `BUYER_BLACKLISTED` + appeal tool | `marketing-contracts.ts:479-491` | yes |
| Blacklisted buyer at delivery | silent skip | `marketing-contracts.ts:1075-1077` | **no disclosure** |
| Missed delivery | shortfall, penalty payable, buyback lien, `CONTRACT_DEFAULT` | `marketing-contracts.ts:1334-1409` | yes, costly |
| Buyer default | receivable haircut, blacklist, standing hit, collection/write-off notices | `marketing-contracts.ts:834-1000` | yes |
| Lien-blocked lots | skipped and counted; notice names `pay_off_lien` | `marketing-contracts.ts:1128-1136`, `:1400-1405` | yes |
| Caller-forged price | price derived except zero-spot fallback | `marketing-contracts.ts:528-529` | partial |
| Duplicate settlement | contract transitions out of `open`; due filter requires `open` | `marketing-contracts.ts:1063-1070`, `:1419-1446` | yes |

## Trace

Most paths reject specifically and preserve state. The two weak paths are the zero-spot caller-price fallback and the silent blacklisted-buyer skip. No path was found that mints cash: penalties are payables, revenue is posted once against delivered lots, and the deferred receivable is credited when paid.

## Stage verdict

**Partially functional.** Rejections are specific and recoverable except the silent blacklist stall; the zero-spot fallback admits caller economics.
