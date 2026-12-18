# Findings and fixes — feed-mill receiving destination (`feed_mill`)

Ranked **Critical / High / Medium / Low**. Each finding names the exact current source authority to change and a paired positive and negative regression scenario. All findings are **source-verified** (current `src/`), not runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| FM-RIVAL-OCCUPANCY | Medium | Open | `remainingReceivingBu` omits rival/competitor occupancy that the booking gate enforces |
| FM-NO-MATRIX-ROW | Medium | Open | `feed_mill` has no market-channel row, so `get_elevator_matrix` cannot rank it |
| FM-PROVISIONAL-BAND | Low | Open | The 6,000 bu/day feed-mill receiving band is a low-confidence provisional estimate |

No Critical or High finding was found.

## Resolved since prior audit

**None.** The prior report (dated 2026-12-16 in this folder) listed three open findings, and all three reproduce against today's `src/` (logistics.ts modified after that report):

- `FM-RIVAL-OCCUPANCY` — still open: `remainingReceivingBu` (logistics.ts lines 151–166) subtracts only `bookedDeliveryBu`, while `schedule_delivery.invoke` (lines 1346–1349) and `scheduleHaulBooking` (lines 676–679) subtract `already + npcBooked`. Confirmed source-verified.
- `FM-NO-MATRIX-ROW` — still open: `markets.json#channels` has no `feed_mill` row, while `receiving.json` does and `schedule_delivery dest=feed_mill` accepts it. Confirmed source-verified/committed-artifact.
- `FM-PROVISIONAL-BAND` — still open: `receiving.json` provenance is `estimate`/`low` and there is no `PROVISIONAL_REGISTER` row or calibration band for the feed-mill band. Confirmed committed-artifact.

The prompt note that "L-01 reproduced" and that L-02/FM-01 remain caveats is consistent with this re-derivation. No prior finding was silently retired.

---

## FM-RIVAL-OCCUPANCY — `remainingReceivingBu` omits rival occupancy

**Severity:** Medium
**Status:** Open
**Stages affected:** 3 (Free capacity), 4 (Ranking)

**Claim.** `remainingReceivingBu` reports `receivingCapacityBu - bookedDeliveryBu(farm bookings only)`, but the live `schedule_delivery` gate enforces `already + npcBooked + bushels <= capacityBu`, where `npcBooked = competitorQueueBuForDay`. `rankHaulDestinations` filters candidates on the NPC-free `remainingReceivingBu >= quantityBu`, so it can prefer a receiver the booking gate refuses with `SLOT_FULL`. Source-verified; no runtime claim.

**Evidence.** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` (lines 151–166), `#competitorQueueBuForDay` (line 283), `#rankHaulDestinations` filter (line 476), `schedule_delivery.invoke` capacity gate (lines 1346–1379), `#scheduleHaulBooking` gate (lines 676–693).

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`, subtract `competitorQueueBuForDay(state, state.clock.day)` alongside `bookedDeliveryBu(...)`, and pass the booking's `dueDay`/`dueYearIndex` through so the read uses the same day/year as the gate. Keep the `Math.max(0, ...)` floor. Mirror the same subtraction in `#rankHaulDestinations`' candidate filter (line 476) so the displayed `destinations[].remainingCapacityBu` and the chosen receiver agree with `schedule_delivery`. Do not change the booking gate itself (it is already correct).

**Regression scenarios.**
- **Positive:** seed 3, a day with `competitors.elevatorSlots` occupancy `N > 0` at `feed_mill`; `get_elevator_matrix` reports `remainingCapacityBu = 6000 - farmBooked - N`, and `schedule_delivery dest=feed_mill bushels=remainingCapacityBu` is accepted (no `SLOT_FULL`). A second truck routed to that receiver is not stranded.
- **Negative:** with `N = 0` (no rival slots), the readout is unchanged from today's value and existing booking/matrix behaviour stays byte-identical; a deliberately over-capacity `bushels` still returns `SLOT_FULL` with `nextAvailableDay`.

## FM-NO-MATRIX-ROW — `feed_mill` has no market-channel row

**Severity:** Medium
**Status:** Open
**Stages affected:** 4 (Ranking); economic consequence in 5 (Settlement)

**Claim.** `rankHaulDestinations` enumerates `catalog.markets.channels`; `feed_mill` exists only in `receiving.json` (receiving band and canonical key) and in `products/manifest.json` as an input supplier, not as a market channel. Consequently `get_elevator_matrix` never lists it in `destinations[]`, rejects a caller `dest=feed_mill` as `VALIDATION_ERROR`, and discloses no distance for it — even though `schedule_delivery dest=feed_mill` and `settle_elevator dest=feed_mill` accept it. A feed-mill haul also gets no channel premium/basis at settlement. Source-verified/committed-artifact; no runtime claim.

**Evidence.** `src/farmbench/catalog/data/markets/markets.json#channels` (no `feed_mill` id), `src/farmbench/catalog/data/grain-handling/receiving.json#receiving[feed_mill]`, `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (line 470), `#getElevatorMatrix.invoke` dest validation (lines 840–855), `#haulDistanceKm` (line 210, `feed_mill: 24` hard-coded at line 200), `elevator.ts#destinationRealizedPriceCents` premium fallback (lines 1283–1298).

**Fix (exact file/symbol).** Add a `feed_mill` channel row to `src/farmbench/catalog/data/markets/markets.json#channels` with `channel_type: "elevator"`, the bushel crop ids the feed mill can receive (the set used by `spot_elevator`, excluding non-bushel flower/root crops), `delivery_slots: ["morning", "afternoon"]`, a published `price_premium_pct` with `provenance: { source: "estimate", confidence: "low" }`, and — if a catalog distance field is supported — the 24 km leg; otherwise move `HAUL_DISTANCE_KM.feed_mill` in `src/farmbench/tools/registry/logistics.ts` behind a catalog lookup. Regenerate the catalog hash/tool manifest through the sanctioned scripts. Keep `canonicalDeliveryDest` mapping `feed_mill → feed_mill` unchanged so capacity keys do not split.

**Regression scenarios.**
- **Positive:** `get_elevator_matrix cropId=corn bushels=...` lists `feed_mill` in `destinations[]` with its distance, net revenue, free capacity and a `dest=feed_mill` selection returns `OK`; `schedule_delivery dest=feed_mill` followed by `haul_load`/`settle_elevator` posts cash with the channel premium applied once.
- **Negative:** the existing channel rows keep their ids, crop sets, prices and ranks; non-bushel lots (bunches, roots) still fail the `bushelOnlyLotBlock` / `haul_load` unit gate and are never routed to the feed mill; a non-grain crop never gains a spurious feed-mill offer.

## FM-PROVISIONAL-BAND — the 6,000 bu/day feed-mill band is provisional

**Severity:** Low
**Status:** Open
**Stages affected:** 1 (Catalog identity)

**Claim.** The `feed_mill` receiving band is catalog-derived and not caller-overridable, but its provenance is `estimate` / confidence `low` with no `PROVISIONAL_REGISTER` row, source binding, tolerance or calibration band. It is an auditable placeholder, not a measured daily throughput — source-derived arithmetic cannot establish economic viability.

**Evidence.** `src/farmbench/catalog/data/grain-handling/receiving.json` (row `feed_mill`, `provenance: "Provisional per-buyer receiving bands ... confidence: low"`); `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu` (line 133); `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` has no feed-mill/receiving-band row.

**Fix (exact file/symbol).** Add a `feed-mill-receiving-bu-per-day` (value 6000, unit `bu/day`, tolerance e.g. ±15%) row to `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` with an owner, tracking issue, `sourceId` equal to `constantId` and a limitation note; bind it to `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` and add a matching band in `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` so coverage checks see it as one tracked authority. Keep `receivingCapacityBu` reading the catalog value so a future calibration row can supersede it without a code edit.

**Regression scenarios.**
- **Positive:** provenance/calibration coverage reports the band as `provisional` with a bound and source, and a catalog-only edit to 6,500 bu/day changes both the matrix readout and the booking gate with no handler change.
- **Negative:** the band stays finite and bounded; a caller-supplied capacity argument still cannot raise it, and `receivingCapacityBu` still returns the published band and uses `ELEVATOR_DAILY_BU_CAP = 5000` only when a destination has no published band.

Back to the [pack index](README.md).
