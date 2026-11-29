# Stage 04 — Ranking

**Stage verdict:** Partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `rankHaulDestinations` ranks by price, distance, moisture, queue | `logistics.ts:435-527`; `elevator.ts#elevatorBuyerAlternatives:585+` | source-verified |
| Competitor occupancy folded into queuedBu | `logistics.ts:472,485-518` | source-verified |
| Second truck prefers an open receiver by net revenue | queue idle cost lowers net revenue | source-verified |
| Full receiver explicitly skipped | no zero-free filter in ranking | **L-02** — source-verified |

**Trace:** market price + catalog channels + booked/competitor queue → offers → net revenue sort → work order → booking gate (`SLOT_FULL`). The receiver is not stranded permanently: the matrix discloses free capacity and the booking rejection is specific and non-destructive, but ranking itself can still select a full destination.

**Findings:** [L-02](../findings-and-fixes.md).
