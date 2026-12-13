# Stage 7 - Failure modes and recovery

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` | Yes (field id not echoed in engine result; handler echoes `fieldId`) | Yes, returns input state | Yes, retry with a valid id | `src/farmbench/engine/beneficials.ts` (144); `field-work.ts` (1795) |
| Invalid product | `UNKNOWN_PRODUCT` with `beneficialId` | Yes | Yes | Yes, pick a published id | `field-work.ts` (1737-1739) |
| No standing crop | `NO_ACTIVE_CROP` | Yes | Yes | Yes, plant first | `beneficials.ts` (147-148) |
| Wrong target crop | `INCOMPATIBLE_BENEFICIAL` | Yes | Yes | Yes, choose a compatible crop/beneficial | `beneficials.ts` (149-151) |
| Six active releases | `RECORD_CAP_EXCEEDED` | Yes | Yes | Yes, wait for expiry | `beneficials.ts` (156-158) |
| Missing/mismatched lot | `INSUFFICIENT_INVENTORY` | Yes | Yes | Yes, order the matching lot or omit `lotId` | `beneficials.ts` (166-171) |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Yes | Yes, sell or borrow first | `beneficials.ts` (176-178) |
| Same-day duplicate | `PRECONDITION_FAILED` + `DUPLICATE_RELEASE` reason | Yes | Yes | Yes, retry another day | `field-work.ts` (1744-1758); `beneficials.ts#beneficialReleasedToday` (90-101) |

## Trace

Every rejection returns the untouched input state and a named code; the ledger and inventory writes happen only after all gates (`beneficials.ts` 172-220). The same-day duplicate guard is the only idempotency gate; a second release on a later day is allowed and counts against the cap. An expired release is not a failure: it simply stops consuming the cap and the next release prunes it from the list (`beneficials.ts` 204). The handler validates the beneficial id before the field lookup, so an unknown field with a valid product reaches `UNKNOWN_FIELD`.

No failure path was found that mutates cash, inventory or the release list.

## Findings

None.

## Regression scenarios

- Positive: each rejection leaves `state` reference-identical to the input and no ledger entry is posted.
- Negative: after a rejection, a valid release still succeeds and charges once.
