# `feed_mill` receiving destination audit

Entity: the `feed_mill` receiving destination and the haul path that serves it. Question: does each
buyer have a distinct receiving band, and can a second truck route to a receiver that is not full
instead of idling in one shared queue?

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** `feed_mill` has its own catalog receiving band
  (6,000 bu/day), its own canonical receiving key, a capacity-derived free-space read, a `SLOT_FULL`
  booking gate, haul booking consumption, and a reconciled settlement ticket. But `feed_mill` is
  not a `markets.channels` entry, so `rankHaulDestinations` can never surface or prefer it; and the
  matrix/ranking capacity reads ignore competitor occupancy that the booking gate enforces.
- **Economic result: Not established.** The 6,000 bu/day band is a low-confidence provisional
  estimate (`receiving.json` provenance). `feed_mill` is usable only by explicitly naming it; the
  net-revenue ranking never routes to it, so "second truck goes to the non-full receiver" is only
  realised among the channels that do appear (spot elevator, co-op, food hub, CSA, etc.).

## Enhancement pass

Re-verified every finding against current `src/farmbench` (same fixed setup;
runtime not re-probed): **5 confirmed / 0 corrected / 0 invalidated / 1 new**.
L-03, L-02, L-01, L-04 and L-05 reproduce at their cited symbols. NEW-01
records that competitor occupancy is a single global day pool
(`competitorQueueBuForDay`, `logistics.ts:289-297`) subtracted from every
receiver's booking gate, so per-buyer receiving independence is defeated one
layer below ranking. Details in `findings-and-fixes.md`.

## Documents
- [stage-01-03-receiving-identity-capacity.md](stage-01-03-receiving-identity-capacity.md) — stages 1–3
- [stage-04-05-ranking-settlement.md](stage-04-05-ranking-settlement.md) — stages 4–5
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts
Critical 0 · High 1 · Medium 2 · Low 3
