# Stage 7 - Failure modes and recovery

Question: for a missing counterparty key, an out-of-range standing, a blocked sale on low standing, a missed lease notice and a caller-forged band, is each rejection specific, non-destructive and recoverable?

## Verdict

Partially functional. Missing keys, out-of-range values and forged bands are handled safely. The low-standing path never blocks (only discounts), and the cancellation recovery is economically unsound because it does not reverse the standing credit (NEW-01).

## Evidence matrix

| Failure mode | Authority / exact symbol | Evidence class | Observed behaviour |
| --- | --- | --- | --- |
| Missing counterparty key | `reputation.ts#getInputSupplierReputationScore` lines 387-396 falls back to the legacy key then `#getCounterpartyReputation` (default 50); writer seeds from `?? defaultCounterpartyReputation()` (415-418) | source-verified | Tolerated: neutral, no crash |
| Out-of-range standing on write | `reputation.ts#adjustReputation` line 238 -> `clampScore` (0..100, non-finite -> 50) | source-verified | Clamped |
| Out-of-range standing persisted | `invariants-community.ts#assertReputation` lines 206-227 rejects score outside 0..100 | source-verified | Fails closed |
| Reload parity | `invariants-standing-reload.ts#assertStandingReloadRoundTrip` (called from `invariants.ts:189`) re-parses state and compares every reputation key/score | source-verified | Pass |
| Blocked sale on low standing | No supplier block exists: `inputAvailability` floors at 0.8 of requested; only credit rating (`supplierRequiresCashOnDelivery`) can gate | source-verified | No block; discount only |
| Missed lease notice | Not this entity (landlord/regulator); supplier is uninvolved | source-verified | Not applicable |
| Caller-forged band/score | `order_input` closed schema; handler reads no score/band; `get_reputation` closed schema | source-verified | Fail closed |
| Unknown product/supplier | `inputs.ts:176-186` returns `UNKNOWN_ID` with the id, state unchanged | source-verified | Specific, non-destructive |
| Cancellation reverses standing credit | `cancelInputOrder` lines 453-474 docks flat `-1`, refunds full non-seed amount | source-verified | **Not recoverable to pre-order standing - NEW-01** |
| Double cancellation | `input_supplier_cancelled:<orderId>` marker (453-455) docks once | source-verified | Pass |
| Re-delivery double credit | `input_supplier_settled:<orderId>` marker (`input-supplier-standing.ts:13,24-53`) | source-verified | Pass |

## Trace

The boundary is defensive: unknown ids are reported by name without mutation, the closed schema refuses unexpected keys, and persisted scores are both clamped on write and rejected if corrupt on read, with a reload round-trip invariant. The supplier relationship has no blacklist or block stage - unlike buyers - so "blocked sale on low standing" does not exist here: the worst standing still allows an order, just at a higher service fee and lower fill fraction.

Recovery is the weak seam. Cancellation refunds the cash for non-seed orders but only docks one standing point, so a large order that earned `+2` keeps `+1` forever; the marker prevents a second dock but also prevents any correction. Repeating the order/cancel cycle is a legal, bounded-standing exploit rather than a rejection, so the failure mode is economic, not a crash.

## Findings

- **NEW-01 (High)** - standing mint via place-then-cancel. See [findings-and-fixes.md](./findings-and-fixes.md#new-01).
