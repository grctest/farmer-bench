# Stage 5: Payment and stacking

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Claim posts receivable/gov-payment revenue with no caller amount | `disaster-aid.ts:264-280` |
| Reachable | Pool from `grazing_disaster` funds or the constant | `disaster-aid.ts:161-165` |
| Executed | `paymentCents = min(acres × 6,000, pool, remainingRecovery)` | `disaster-aid.ts:499-506` |
| Effective | Recovery cap counts prior aid + settled insurance for the same event/field/year | `disaster-aid.ts:199-221`, `:474-486` |
| Observable | Returns cap, prior recovery and pool | `disaster-aid.ts:317-335` |
| Settled | Balanced entry; scheduled cash receipt | `disaster-aid.ts:264-314` |
| Repeatable | **Recovery key is per field and per kind** | `disaster-aid.ts:163-169`, `:250-255` |

## Trace and notes

- **F-06 (High):** the recovery cap is bypassed across buckets. The recovery key includes `fieldId` (`disaster-aid.ts:163-169`), a feed claim and a grazing claim use different dedupe keys, and `insuredRecoveryCentsForEvent` only counts policies whose `settledYear` is already the current year (`:171-197`). A later insurance settlement is therefore not netted against aid already paid.
- The grazing pool is separate and cannot be replenished by a caller; only claims decrement it (`disaster-aid.ts:230-238`, `:290-292`).
- `disasterAidStatus` reports the cap from filed acres while the claim uses verified acres (`disaster-aid.ts:301` vs `:485`) (Low, shared with feed aid).

Findings: F-06, F-07 (Low).
