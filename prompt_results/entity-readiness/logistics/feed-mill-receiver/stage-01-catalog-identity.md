# Stage 1 - Catalog identity

The `feed_mill` receiving row must load with its own band from the receiving catalog, and a caller-supplied capacity must be rejected.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Receiving row exists | Pass | source-verified | `src/farmbench/catalog/data/grain-handling/receiving.json:26-30`: buyer `feed_mill`, key `feed_mill`, 6,000 bu/day |
| Band is loaded into the capacity table | Pass | source-verified | `src/farmbench/tools/registry/logistics.ts:120-126` builds `BUYER_RECEIVING_CAPACITY_BU` from the catalog file |
| Distinct key and distance | Pass | source-verified | `canonicalDeliveryDest` (`logistics.ts:238-246`); `HAUL_DISTANCE_KM.feed_mill = 24` (`:198-206`) |
| Caller capacity rejected | Pass | source-verified | `schedule_delivery` and `get_elevator_matrix` read `dest`/`destination` and quantities only (`:1312-1356`, `:808-848`); no capacity argument exists |
| Matrix discloses the destination | Partial | source-verified | `receivingDestinationCapacities` lists all seven keys including `feed_mill` (`:177-192`, `:917-920`), but the ranked/selectable set comes from market channels and has no `feed_mill` (`src/farmbench/catalog/data/markets/markets.json`); `get_elevator_matrix dest=feed_mill` is refused at `:849-864` |
| Path to book the destination | Pass | source-verified | `schedule_delivery` accepts any `dest` string and canonicalizes it (`:1312-1316`, `:1354-1397`) |

## Full trace

- **Public tool:** `get_elevator_matrix` (`logistics.ts:798-945`), `schedule_delivery` (`:1306-1408`).
- **Handler:** matrix invoke (`:808-944`); schedule invoke (`:1312-1407`).
- **Mutation:** matrix none; schedule appends a `delivery` item (`:1388-1404`).
- **Night caller:** haul work order / delivery settlement.
- **Observation:** `receivingDestinations` in the matrix (`:917-920`).
- **Ledger effect:** none at booking.
- **Source symbols:** `receivingCapacityBu`, `receivingDestinationCapacities`, `canonicalDeliveryDest`.
- **Evidence class:** source-verified.

## Analysis

The band is real catalog data and the caller cannot set it. The inconsistency is discovery: `feed_mill` appears in the capacity readout but is absent from the channel list that defines what the matrix can rank or quote, so an agent cannot ask the matrix about it even though it can book it manually by id.

## Stage findings

- **FM-01 (Medium):** `feed_mill` is listed as a capacity but cannot be ranked or quoted by the matrix.
- **FM-03 (Low):** the band is bound to a module-level import rather than the invocation catalog.
