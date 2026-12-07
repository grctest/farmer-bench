# Findings and fixes — `feed_mill` receiving destination

Counts: **Critical 0 · High 1 · Medium 1 · Low 3**. Runtime not re-probed; all findings source-derived.

---

## L-03 (High) · `feed_mill` has a receiving band but is not a rankable buyer
- **Evidence:** source-verified.
- **Where:** `src/farmbench/catalog/data/grain-handling/receiving.json:24-28` (band + key) and
  `src/farmbench/tools/registry/logistics.ts:202` (distance), versus
  `src/farmbench/catalog/data/markets/markets.json` (channel ids exclude `feed_mill`) and the
  channel-driven ranker `logistics.ts:480-488`. Matrix fallback `logistics.ts:847-851`, per-offer
  capacity `:920-924`.
- **Why it matters:** the audited entity is never offered to an agent by the net-revenue ranking and
  never appears in the matrix's ranked destinations; only an agent that already knows the string
  `feed_mill` can use it. The "second truck routes to the feed mill" capability is effectively dead,
  and `get_elevator_matrix` silently shows a different chosen destination when `feed_mill` is
  requested.
- **Fix:** add a `feed_mill` entry to `markets.channels` (with its crop ids, delivery slots and
  provenance) so it flows through `rankHaulDestinations`; or, if it is intentionally non-market,
  remove its receiving band and stop listing it in `receivingDestinations`. Make
  `get_elevator_matrix` return the requested destination's own row or an explicit
  `DEST_NOT_RANKED` instead of substituting `ranked[0]`.
- **Positive regression:** `get_elevator_matrix(dest='feed_mill', crop='corn', bushels=1000)` returns
  `dest: 'feed_mill'`, includes it in `destinations`, and `schedule_delivery` to it succeeds while
  the spot elevator is farm-full.
- **Negative regression:** a request for a truly unknown destination returns an explicit rejection
  (not a silent substitution) and books nothing.

---

## L-02 (Medium) · Free-capacity reads ignore competitor occupancy that the booking gate enforces
- **Evidence:** source-verified.
- **Where:** farm-only free space `logistics.ts:153-168` (uses `bookedDeliveryBu` `:539-555`); matrix
  `:176-191,896-904,920-924`; ranking filter `:486-487`; competitor term `:289-297`; booking gate
  `:684-701,1310-1343`.
- **Why it matters:** the matrix and ranking can advertise a receiver as open (`remainingBu`), then
  `schedule_delivery` rejects with `SLOT_FULL` because NPC slots are full. That is exactly the
  "stranded second truck" failure the entity is meant to avoid, just moved from ranking to booking.
- **Fix:** subtract `competitorQueueBuForDay(state, day)` from the displayed `remainingBu` and the
  ranking filter (or show both farm-free and total-free explicitly), using the same day/year the
  booking gate uses.
- **Positive regression:** when NPC occupancy fills `feed_mill`, the matrix reports zero free
  capacity and ranking skips it; a second truck is routed elsewhere.
- **Negative regression:** with no NPC occupancy the displayed free capacity equals the booking
  gate's accepted bushels exactly.

---

## L-01 (Low) · The `feed_mill` 6,000 bu/day band is a low-confidence provisional estimate
- **Evidence:** source-verified (provenance) / committed-artifact (the number).
- **Where:** `receiving.json:3` (provisional, estimate, low confidence), `:24-28`.
- **Why it matters:** capacity-driven routing and queue economics are only as good as this band; it
  is at least catalog-derived and not caller-overridable (verified: no capacity arg is read).
- **Fix:** record a calibrated throughput source in the source register and regenerate the band;
  keep the provisional label until then.
- **Positive regression:** `receivingCapacityBu` returns the sourced band and the matrix labels its
  provenance.
- **Negative regression:** a caller passing a capacity-like arg is still ignored/rejected.

---

## L-04 (Low) · Capacity lookup keyed by buyer id instead of canonical receiving key
- **Evidence:** source-verified (latent).
- **Where:** `receivingCapacityBu` `logistics.ts:119-125,135-144`; calls at `:486,920-924`;
  canonicalisation `:229-245`.
- **Why it matters:** if a buyer id ever differs from its receiving key (the mapping exists for that
  reason), the lookup misses and silently returns the 5,000 bu elevator fallback.
- **Fix:** canonicalise before the capacity lookup: `receivingCapacityBu(catalog, canonicalDeliveryDest(dest))`.
- **Positive regression:** with a divergent alias, ranking reports the buyer's true band.
- **Negative regression:** identity-mapped rows are unchanged.

---

## L-05 (Low) · `deliverySlotsForDest` ignores the destination
- **Evidence:** source-verified.
- **Where:** `logistics.ts:247-258` (`coop_contract` vs `spot_elevator` only).
- **Why it matters:** `feed_mill` inherits the spot-elevator receiving slots, so its phase gate is not its own.
- **Fix:** resolve slots from the destination's channel (or a receiving-slot catalog keyed by receiving key).
- **Positive regression:** a `feed_mill` booking outside its own slots returns `OUT_OF_HOURS`.
- **Negative regression:** spot-elevator and co-op slot behaviour is unchanged.
