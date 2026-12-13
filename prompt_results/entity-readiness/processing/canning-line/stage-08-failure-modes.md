# Stage 8 - Failure modes and recovery

**Prompt claim.** Enumerate insufficient raw lot, the six-line cap, a caller-supplied price, a stale lot, a blocked lien sale and a duplicate batch. Verify each rejection is specific, non-destructive and recoverable without minting cash or lots.

**Stage verdict: Partial.**

## Evidence matrix

| Failure | Source path | Code | Non-destructive | Recoverable |
|---|---|---|---|---|
| Unknown line / raw lot | `value-added-processing.ts:731-736` | `UNKNOWN_ID` | yes | build/acquire |
| Zero/negative lot | `:737` | `INVALID_QUANTITY` | yes | acquire |
| Wrong raw product | `:749-758` | `UNKNOWN_PRODUCT` | yes | use an accepted produce id |
| Withdrawal active (meat inputs) | `:768-777` | `WITHDRAWAL_BLOCKED` | yes | wait / clean herd |
| Capacity used | `:788-798` | `CAPACITY_EXCEEDED` + remaining kg | yes | next day |
| Batch cap 24 | `:800-802` | `RECORD_CAP_EXCEEDED` | yes | sell/dispose |
| Insufficient cash | `:854-860` | `INSUFFICIENT_FUNDS` | yes | borrow/sell |
| No provenance | `:865-867` | `NO_PROVENANCE` | yes | acquire valued lot |
| Build without cash | `:663-665` | `INSUFFICIENT_FUNDS` | yes | borrow |
| Repeat build | `:657-659` | `ALREADY_INSTALLED` | yes | use owned line |
| Six-line cap | `:660-662` | `RECORD_CAP_EXCEEDED` | yes | by design |
| Caller price | echo (`tools/registry/value-added-processing.ts:149-161`) | `OK` + `ignoredArgs` | yes | none |
| Stale lot at sale | `finishedGoodSaleGate` (`:533-548`) | `EXPIRED_PRODUCT` | yes | dispose |
| Lien-blocked sale | `market-channels.ts:813-825`, `markets.ts:197-201` | `SALE_REQUIRES_LIEN_RELEASE` | yes | release |
| Expired graded lot at intake | no guard (`:735-758`) | `OK` - laundered | **no** | not recoverable; CN-03 |
| Duplicate batch | no guard (`:884-889`) | `OK` - second batch | **no** | not recoverable; CN-06 |
| Oversized direct quantity | `market-channels.ts:601-607`, `markets.ts:1009-1011` | `HARNESS_ERROR` | state unchanged | retry smaller; CN-08 |
| Spoiled first lot at `sell_product` | `markets.ts:179-180`, gate `:228` | `EXPIRED_PRODUCT` | yes | dispose; no lot selector (CN-07) |

## Trace

Each engine rejection returns `{ok:false, code}` and each handler returns the original state (`tools/registry/value-added-processing.ts:101-104`, `:139-141`, `:310-312`); guards precede mutations. Two paths are not rejections: an expired graded lot is silently accepted, and a repeated batch call is silently a second batch.

## Findings

- CN-03 (High): expired graded lot accepted.
- CN-06 (Medium): duplicate batch not idempotent.
- CN-07 (Medium): `sell_product` first-lot blocking.
- CN-08 (Medium): oversized direct sale -> `HARNESS_ERROR`.
