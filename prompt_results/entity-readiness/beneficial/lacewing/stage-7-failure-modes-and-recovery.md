# Stage 7 - Failure modes and recovery

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` | Yes | Yes | Yes | `src/farmbench/engine/beneficials.ts` (144); `field-work.ts` (1795) |
| Invalid product | `UNKNOWN_PRODUCT` + `beneficialId` | Yes | Yes | Yes | `field-work.ts` (1737-1739) |
| No standing crop | `NO_ACTIVE_CROP` | Yes | Yes | Yes | `beneficials.ts` (147-148) |
| Wrong target crop | `INCOMPATIBLE_BENEFICIAL` | Yes | Yes | Yes | `beneficials.ts` (149-151) |
| Six active releases | `RECORD_CAP_EXCEEDED` | Yes | Yes | Yes | `beneficials.ts` (156-158) |
| Missing/mismatched lot | `INSUFFICIENT_INVENTORY` | Yes | Yes | Yes | `beneficials.ts` (166-171) |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Yes | Yes | `beneficials.ts` (176-178) |
| Same-day duplicate | `PRECONDITION_FAILED` + `DUPLICATE_RELEASE` | Yes | Yes | Yes | `field-work.ts` (1744-1758); `beneficials.ts#beneficialReleasedToday` (90-101) |

## Trace

All gates run before the ledger and inventory writes (`beneficials.ts` 172-220); every rejection returns the input state with a named code. An expired release is not a failure: it stops consuming the cap and is pruned on the next release (`beneficials.ts` 204). The same-day guard is the only idempotency gate; a second release on a later day is accepted and counted against the cap.

No failure path mutates cash, inventory or the release list.

## Findings

None.

## Regression scenarios

- Positive: each rejection returns the input state unchanged and posts no ledger entry.
- Negative: after a rejection, a valid release still succeeds and charges once.
