# Stage 6 — Sale decision

**Question:** can the agent observe the spike and sell at the engine-derived
bumped close?

## What the source shows

- The spike publishes one stable `PRICE_SPIKE_START` notice when first observed
  active and one `PRICE_SPIKE_END` after expiry
  (`priceSpikeLifecycleNotices` in `src/farmbench/engine/market-system.ts`),
  keyed by event id so a replay cannot duplicate it.
- `marketEventReadout` exposes the window and `daysRemaining`; the market board
  and observation carry it.
- `sell_spot` is evening-only (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`),
  and the spike lasts `duration_ticks: 4` = one full day, so the evening of the
  spike day is inside the window. A sale that evening settles at the bumped
  quote.

## Verdict

**Works with a timing caveat.** The window is exactly one day, so the agent has
one evening sale opportunity per spike; a missed evening leaves only the
unshocked close. That is a design property, not a defect, but it makes the lens
sharp and unforgiving.

## Evidence

Source-verified: `engine/market-system.ts#priceSpikeLifecycleNotices`,
`#marketEventReadout`; `catalog/data/events/events.json` (`duration_ticks: 4`).
