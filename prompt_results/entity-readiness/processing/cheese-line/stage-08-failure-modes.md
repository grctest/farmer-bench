# Stage 8 - Failure modes and recovery

**Prompt claim.** Enumerate insufficient raw lot, the six-line cap, a caller-supplied price, a stale lot, a blocked lien sale and a duplicate batch. Verify each rejection is specific, non-destructive and recoverable without minting cash or lots.

**Stage verdict: Partial.**

## Evidence matrix

| Failure | Source path | Code | Non-destructive | Recoverable |
|---|---|---|---|---|
| Unknown line | `value-added-processing.ts:731-733` | `UNKNOWN_ID` | yes | build the line |
| Unknown raw lot | `:735-736` | `UNKNOWN_ID` | yes | acquire a milk lot |
| Zero/negative raw lot | `:737` | `INVALID_QUANTITY` | yes | acquire a positive lot |
| Wrong raw product | `:749-758` | `UNKNOWN_PRODUCT` | yes | use `milk` |
| Withdrawal active | `:768-777` | `WITHDRAWAL_BLOCKED` | yes | wait or use a clean herd |
| Daily capacity used | `:788-798` | `CAPACITY_EXCEEDED` with `capacityKgPerDay`, `remainingKg` | yes | next day |
| Batch cap (24) | `:800-802` | `RECORD_CAP_EXCEEDED` | yes | sell or dispose old batches |
| Insufficient cash | `:854-860` | `INSUFFICIENT_FUNDS` | yes | borrow / sell |
| No provenance | `:865-867` | `NO_PROVENANCE` | yes | acquire a valued lot |
| Insufficient cash to build | `:663-665` | `INSUFFICIENT_FUNDS` | yes | borrow |
| Repeat build | `:657-659` | `ALREADY_INSTALLED` | yes | use the owned line |
| Six-line cap | `:660-662` | `RECORD_CAP_EXCEEDED` | yes | none (cap by design) |
| Caller price | tool echoes `ignoredArgs` (`tools/registry/value-added-processing.ts:149-161`) | `OK` with echo | yes | none needed |
| Stale lot at sale | `finishedGoodSaleGate` (`:533-548`) | `EXPIRED_PRODUCT` | yes | `dispose_expired_finished_good` |
| Lien-blocked sale | `market-channels.ts:813-825`, `markets.ts:197-201` | `SALE_REQUIRES_LIEN_RELEASE` | yes | `pay_off_lien` / release |
| Duplicate batch call | no guard (`:884-889`) | `OK` - second batch minted | **no** (consumes more raw, posts more cost) | not recoverable; CL-05 |
| Oversized direct quantity | `matchingLots` has no quantity filter for finished goods (`market-channels.ts:601-607`); `sellSpotLot` throws `RangeError` (`markets.ts:1009-1011`) | dispatcher `HARNESS_ERROR` (unexpected throw) | state unchanged, but a harness-class code | retry with a smaller quantity; CL-07 |
| `sell_product` behind a spoiled first lot | `markets.ts:179-180` picks the first matching lot; gate at `:228` | `EXPIRED_PRODUCT` | yes | dispose the first lot; no lotId routing (CL-06) |

## Trace

Every engine rejection returns `{ok:false, code}`; the registry handler maps it to `{state, code, data}` with the **original** state (`tools/registry/value-added-processing.ts:101-104`, `:139-141`, `:310-312`). No rejection path posts a ledger entry, mints a lot or consumes inventory - verified by reading each guard before its mutation. `ALREADY_INSTALLED` is checked before the capital posting, and `MAX_PROCESSING_LINES` before it, so a failed build is a strict no-op.

The two exceptions are not rejections: a repeated `process_value_added_batch` call is a legitimate second batch (no idempotency), and an oversized direct sale escapes as a thrown `RangeError` rather than a domain rejection.

## Findings

- CL-05 (Medium): duplicate batch call is not idempotent.
- CL-06 (Medium): `sell_product` first-lot blocking without a lot selector.
- CL-07 (Medium): `sell_direct` oversized quantity -> `HARNESS_ERROR` instead of a domain rejection.
