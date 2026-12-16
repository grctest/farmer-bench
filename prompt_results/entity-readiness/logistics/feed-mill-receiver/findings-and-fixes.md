# Findings and fixes - feed-mill receiving destination (feed_mill)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| FM-RIVAL-OCCUPANCY | Medium | Open | remainingReceivingBu omits rival occupancy |
| FM-NO-MATRIX-ROW | Medium | Open | feed_mill has no market channel row, so get_elevator_matrix cannot rank it |
| FM-PROVISIONAL-BAND | Low | Open | The 6,000 bu/day feed-mill band is a provisional estimate |

## FM-RIVAL-OCCUPANCY - remainingReceivingBu omits rival occupancy

**Severity:** Medium  
**Status:** Open

**Claim.** The free-capacity read does not subtract neighbouring-farm or competitor occupancy, so `rankHaulDestinations` can prefer a receiver that the booking gate then rejects with `SLOT_FULL`.

**Evidence.** Prompt note records L-02 as reproduced; the receiver band is in `src/farmbench/catalog/data/grain-handling/receiving.json` read by `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu` and `#remainingReceivingBu`.

**Fix.** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`

**Regression scenarios.**

- Positive: The ranked free capacity equals what the booking gate will accept for the same lot and day.
- Negative: With no rival occupancy the read is unchanged.

## FM-NO-MATRIX-ROW - feed_mill has no market channel row, so get_elevator_matrix cannot rank it

**Severity:** Medium  
**Status:** Open

**Claim.** `schedule_delivery dest=feed_mill` is accepted, but the matrix has no channel row for the feed mill, so an agent reading the matrix never sees the destination it could use.

**Evidence.** Prompt note records FM-01; the matrix is `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` over `src/farmbench/catalog/data/markets/markets.json`.

**Fix.** `src/farmbench/catalog/data/markets/markets.json`

**Regression scenarios.**

- Positive: The feed mill appears in the matrix with its band, distance and free capacity, and a booking to it settles.
- Negative: Existing channel rows keep their prices and ranks.

## FM-PROVISIONAL-BAND - The 6,000 bu/day feed-mill band is a provisional estimate

**Severity:** Low  
**Status:** Open

**Claim.** The receiving band is catalog-derived and not caller-overridable, but it is a low-confidence estimate rather than a calibrated buyer figure.

**Evidence.** Prompt note records L-01 as reproduced; `src/farmbench/catalog/data/grain-handling/receiving.json` and the provisional register.

**Fix.** `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`

**Regression scenarios.**

- Positive: The band is registered as a provisional constant with a source binding and tolerance, and a calibration artifact can supersede it.
- Negative: The band stays bounded and cannot be raised by a caller.

Back to the [pack index](README.md).
