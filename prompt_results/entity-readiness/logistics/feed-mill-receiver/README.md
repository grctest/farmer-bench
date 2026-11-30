# Audit pack — feed-mill receiving destination (`feed-mill-receiver`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: L-02 — `rankHaulDestinations` does not exclude zero-free-capacity receivers [Medium]; L-01 — `feed_mill` receiving band is a provisional low-confidence estimate [Low]

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional**

## Technical support

The `feed_mill` destination is a real, distinct receiver: its own catalog band (6,000 bu/day) and 24 km haul distance, a canonical receiving key so bookings cannot split across aliases, a per-receiver free-capacity readout in `get_elevator_matrix`, a capacity-enforced booking gate (`SLOT_FULL`, non-destructive), ranking by distance/net revenue with queue cost, and ticket/freight settlement into the ledger and NAV. Residual: `rankHaulDestinations` does not hard-skip a destination with zero free capacity, so a second truck can be ranked toward a full receiver and only rejected at booking (L-02); the published bands are provisional estimates (L-01).

## Economic results

Not established. Freight, handling and proceeds are state/catalog-derived; no fixed-seed 365-day run was re-probed.

## Persona / frame

AI agent auditing one narrow receiving destination through the public tool surface; seed/ruleset/horizon not probed.

## Entity identity

The `feed_mill` receiving destination in the logistics haul path.

## Stage index

- [Stage 01 — Catalog identity](stage-01-catalog-identity.md)
- [Stage 02 — Canonical destination](stage-02-canonical-destination.md)
- [Stage 03 — Free capacity](stage-03-free-capacity.md)
- [Stage 04 — Ranking](stage-04-ranking.md)
- [Stage 05 — Settlement](stage-05-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **L-02 [Medium]** — `rankHaulDestinations` does not exclude zero-free-capacity receivers; a second truck can be ranked to a full destination and rejected only at booking.
- **L-01 [Low]** — `feed_mill` receiving band is a provisional low-confidence estimate, not a calibrated throughput source.

## Now-fixed items

None claimed from dated packs (this folder had no prior deliverables). All status is derived from current source.

## Trace convention

`TOOL_REGISTRY` → `tools/registry/logistics.ts` (`get_elevator_matrix`, `book_delivery`/spot delivery, `rankHaulDestinations`) → `receivingCapacityBu`/`remainingReceivingBu`/`canonicalDeliveryDest` → `engine/elevator.ts#buildSettlementTicket` → `engine/ledger.ts` → `engine/scoring.ts#computeNav` → `assertStateInvariants`.
