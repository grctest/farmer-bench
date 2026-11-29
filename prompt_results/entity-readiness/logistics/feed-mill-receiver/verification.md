# Verification — feed-mill receiving destination

Scope: source-only; `bun test`, check chain and live model providers not run; no dispatcher probe authorized.

| Check | Method | Result |
| --- | --- | --- |
| `feed_mill` row with own band in receiving catalog | `receiving.json:26-29` | Pass — committed-artifact |
| `receivingCapacityBu` state/catalog-derived, caller capacity rejected | `logistics.ts:128-137` | Pass — source-verified |
| `canonicalDeliveryDest` binds buyer to one key | `logistics.ts:230-238` | Pass — source-verified |
| `remainingReceivingBu` equals handler-enforced free space | `logistics.ts:146-161,642-659` | Pass — source-verified |
| `get_elevator_matrix` discloses per-receiver free capacity | `logistics.ts:169-184,859` | Pass — source-verified |
| `rankHaulDestinations` ranks by distance/net revenue with queue | `logistics.ts:435-527`; `elevator.ts:585+` | Pass — source-verified |
| Full receiver skipped by ranking | no zero-free filter in ranking | **L-02** — source-verified |
| Booking consumes capacity once with specific rejection | `logistics.ts:642-659` | Pass — source-verified |
| Settlement ticket + freight/proceeds + NAV | `elevator.ts:871`; `scoring.ts` | Pass — source-verified |
| Second truck routes to non-full receiver (runtime) | not re-probed | **Not verifiable** this session |
| Stale booking cannot reserve twice (runtime) | idempotency + `SLOT_FULL` source structure | not re-probed |

Evidence: **source-verified** for source claims; **committed-artifact** for catalog JSON; **runtime-probed = none**.
