# Feed-mill receiving destination (`feed_mill`) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; all claims are source-derived unless labelled.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** `feed_mill` has its own receiving band (6,000 bu/day), its own distance (24 km) and its own canonical key; bookings and settlements consume the band once. But the destination is not a market channel, so the matrix never ranks or quotes it even though `schedule_delivery` accepts it by id, and the matrix's "remaining capacity" omits competitor occupancy that the booking gate enforces.
- **Economic result: Not evidenced.** The receiving bands are a low-confidence provisional estimate and no fixed-seed season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-canonical-destination.md](./stage-02-canonical-destination.md) | 2 canonical destination |
| [stage-03-free-capacity.md](./stage-03-free-capacity.md) | 3 free capacity |
| [stage-04-ranking.md](./stage-04-ranking.md) | 4 ranking |
| [stage-05-settlement.md](./stage-05-settlement.md) | 5 settlement |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, queries, and what was not verified |

## Headline findings

| ID | Severity | Finding |
| --- | --- | --- |
| FM-01 | Medium | `feed_mill` has a receiving band and distance but no market-channel row, so `rankHaulDestinations` never offers it and `get_elevator_matrix dest=feed_mill` returns `VALIDATION_ERROR`, while `schedule_delivery dest=feed_mill` works. |
| FM-02 | Medium | `remainingReceivingBu` subtracts only farm bookings, while the booking gate also subtracts competitor occupancy, so the matrix overstates free space and can rank a receiver that returns `SLOT_FULL`. |
| FM-03 | Low | Receiving bands are read from a module-level JSON import; `receivingCapacityBu`'s catalog argument does not select the band, so an invocation catalog cannot move capacity. |
| FM-04 | Low | Economics not evidenced: the 6,000 bu/day band is a low-confidence provisional estimate and no fixed-seed season exists. |

Counts: 0 Critical / 0 High / 2 Medium / 2 Low, all **source-verified** except FM-04's economic claim (**needs-runtime**).
