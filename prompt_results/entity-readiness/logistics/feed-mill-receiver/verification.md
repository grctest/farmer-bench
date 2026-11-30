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

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `catalog/data/grain-handling/receiving.json feed_mill band`, `tools/registry/logistics.ts#BUYER_RECEIVING_CAPACITY_BU`, `tools/registry/logistics.ts#canonicalDeliveryDest`, `tools/registry/logistics.ts#remainingReceivingBu / #receivingDestinationCapacities`, `tools/registry/logistics.ts#rankHaulDestinations (does not skip full receivers)`, `elevator.ts#elevatorBuyerAlternatives`, `elevator.ts#buildSettlementTicket`, `SLOT_FULL gate`, `computeNav`.
