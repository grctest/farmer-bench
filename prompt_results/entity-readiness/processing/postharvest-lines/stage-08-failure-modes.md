# Stage 8 - Failure modes and recovery

**Prompt claim.** Enumerate insufficient raw lot, the eight-line postharvest cap, a caller-supplied price, a stale lot, a blocked lien sale and a duplicate batch. Verify each rejection is specific, non-destructive and recoverable without minting cash or lots.

**Stage verdict: Partial.**

## Evidence matrix

| Failure | Source path | Code | Non-destructive | Recoverable |
|---|---|---|---|---|
| Unknown line / lot | `postharvest.ts:441-449` | `UNKNOWN_ID` | yes | build/acquire |
| Zero/negative lot | `:445-449` | `INVALID_QUANTITY` | yes | acquire |
| Already graded/processed | `:452-470` | `ALREADY_GRADED` | yes | sell the graded lot |
| Crop-share reserved | `:471-482` | `PRECONDITION_FAILED` + `settle_crop_share` | yes | settle crop share |
| Capacity exhausted | `:483-520` | `CAPACITY_EXCEEDED` | yes | next day |
| Unsupported unit | `:448-452`, `:505-520` | `INVALID_UNIT` | yes | use a weight/count lot |
| Insufficient cash | `:521-526` | `INSUFFICIENT_FUNDS` | yes | borrow/sell |
| Repeat build | `:366-369` | `ALREADY_INSTALLED` | yes | use the owned line |
| Eight-line cap | `:367-369` | `RECORD_CAP_EXCEEDED` | yes | by design |
| Build without cash | `:370-372` | `INSUFFICIENT_FUNDS` | yes | borrow |
| Caller price/grade | no argument is read; direct echoes them (`market-channels.ts:920-930`) | `OK` + `ignoredArgs` | yes | none |
| Stale lot at `sell_direct` | `gradedLotSaleGate` (`value-added-processing.ts:444-470`) | `EXPIRED_PRODUCT` | yes | dispose |
| Stale lot at spot/elevator | no gate (PH-01) | `OK` - sold | **no** | not recoverable |
| Lien-blocked sale | `market-channels.ts:813-825` | `SALE_REQUIRES_LIEN_RELEASE` | yes | release |
| Disposal of a not-yet-spoiled lot | `postharvest.ts:760-767` | `PRECONDITION_FAILED` | yes | wait for Night or sell |
| Duplicate processing retry | no once-key; a retry on a partially consumed raw lot grades more of it (`:483-520`, `:565-578`) | `OK` - second graded lot | partially | PH-07 |

## Trace

Engine rejections return `{ok:false, code}` and the tool returns original state (`crop-animal-expansion.ts:93-103`, `:126-133`). Guards precede mutations; a failed build or pass posts nothing. The non-rejection escapes are the expired graded lot sold at spot and the unkeyed retry.

## Findings

- PH-01 (High): stale graded lot is saleable outside the gated outlets.
- PH-07 (Low): no idempotency key on `process_harvest_lot`.
