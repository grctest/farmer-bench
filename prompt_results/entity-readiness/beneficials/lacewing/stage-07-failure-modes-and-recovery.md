# Stage 7 — Failure modes and recovery (`lacewing`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| RECORD_CAP_EXCEEDED / INSUFFICIENT_FUNDS / INSUFFICIENT_INVENTORY | `beneficials.ts#releaseBeneficials` (141–163) | source-verified |
| INCOMPATIBLE_BENEFICIAL / UNKNOWN_FIELD / UNKNOWN_PRODUCT | `#releaseBeneficials` (130–136), `field-work.ts` (1356–1357) | source-verified |

## Complete trace

All engine rejections return unchanged state with specific codes and no ledger/inventory write. Note BEN-02: `INSUFFICIENT_INVENTORY` is unreachable from the public tool because no `lotId` is forwarded and no catalog lot exists; the cash-only path still settles correctly. Expired releases are filtered from cap and suppression. Evidence: source-verified; runtime not probed.

No independent finding for this stage (covered by BEN-02).
