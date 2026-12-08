# Verification — `feed_mill` receiving destination

## Fixed evidence setup
- Seed `42` · current ruleset · opening "standard diversified farm" · horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe; no `bun test`, check chain or live provider).

## Verified (source-verified)
- `feed_mill` loads a distinct receiving band (6,000 bu/day) from the receiving catalog
  (`receiving.json:24-28`), consumed by `BUYER_RECEIVING_CAPACITY_BU` and `receivingCapacityBu`
  (`registry/logistics.ts:119-144`). No caller-supplied capacity is read (`:686,1312`).
- Canonical destination mapping exists and is applied by booking and booked sums
  (`logistics.ts:229-245,539-555,666,1272`).
- Free-space read `remainingReceivingBu` (`:153-168`) and matrix `receivingDestinationCapacities`
  (`:176-191,901-904`).
- Booking gate adds farm + NPC occupancy and returns `SLOT_FULL` with `nextAvailableDay`
  (`:684-701,1310-1343`).
- Ranking is channel-driven and filters on farm-remaining capacity (`:442-536`, filter `:486-487`).
- Haul requires and consumes a same-day booking once, posts freight once
  (`:1038-1056,1113-1133,1194-1220`).
- Settlement ticket (`engine/elevator.ts:916`), replay guard (`:1252`; `logistics.ts:1399-1429`),
  cash reconciliation and single persisted settlement (`logistics.ts:1944-1975`).
- NAV counts the inventory lot until settlement consumes it (`scoring.ts:565-566,777`).

## Contradicted in current source (prompt notes)
- The prompt note "L-02 `rankHaulDestinations` does not skip a zero-free-capacity receiver" is **not
  reproduced literally**: the ranker filters on `remainingReceivingBu >= quantity` (`:486-487`).
  What does reproduce is that both the ranker and the matrix ignore competitor occupancy that the
  booking gate enforces (L-02 as restated).
- The prompt note "feed_mill ... ranking ... live" is **not reproduced**: `feed_mill` is absent from
  `markets.channels`, so it is never ranked (L-03).

## Not verified
- Dispatcher success, actual queue times, and economic outcome at seed 42 (not probed).
- Whether `feed_mill` is intentionally a non-market receiver (design intent not in the docs read).

## Queries used
- `grep` for `feed_mid|remainingReceivingBu|canonicalDeliveryDest|rankHaulDestinations|SLOT_FULL`
  across `src/farmbench` (precise pattern `feed_mill`).
- `python3` parse of `markets.json` (channel ids), `receiving.json` (bands) and
  `input-schema-fallbacks.json` (perennial arg surfaces).
- Direct reads of `registry/logistics.ts` (capacity, ranking, booking, haul, settle),
  `engine/elevator.ts` (ticket symbols), `engine/scoring.ts` (NAV).

## Evidence-class summary
| Class | Use |
|---|---|
| source-verified | all material claims and all findings |
| committed-artifact | the provisional 6,000 bu/day value |
| runtime-probed | none |
| historical | prior L-01/L-02 ids used only as cross-checks |

## Notes
- `lat.md` not modified and `lat check` not run, per the audit brief.

## Enhancement pass

Re-verified against current source under the same fixed setup; runtime not
re-probed.

- **Re-verified (source-verified):** L-03 - `markets.json` channels exclude
  `feed_mill`, the ranker iterates `markets.channels` only
  (`logistics.ts:480-488`), and the matrix falls back to `ranked[0]`
  (`:847-851`). L-02 - `remainingReceivingBu` subtracts farm bookings only
  (`:153-168`) while the gate adds `competitorQueueBuForDay`
  (`:684-701,1310-1343`). L-01 - `receiving.json:3` still marks the band
  provisional/low confidence. L-04 - capacity table keyed by receiving key,
  callers pass buyer id (`:119-125,486,920-924`). L-05 - `deliverySlotsForDest`
  selects only co-op or spot (`:247-258`).
- **New:** NEW-01 - `competitorQueueBuForDay` sums one day-wide slot pool with
  no destination key (`:289-297`) and the booking gates subtract it from every
  receiver (`:684-701,1310-1343`), so NPC occupancy at one buyer blocks all.
- **Not re-verified:** dispatcher success, queue times and the economic result
  at seed 42; whether `feed_mill` is intentionally non-market.

Queries used in this pass: `grep feed_mill`, `grep remainingReceivingBu`,
`grep competitorQueueBuForDay`, `grep rankHaulDestinations`,
`grep deliverySlotsForDest`, `grep receivingCapacityBu`; direct reads of
`logistics.ts`, `receiving.json` and `markets.json`.

Evidence-class summary: source-verified for all dispositions;
committed-artifact for the provisional band; runtime-probed none.
