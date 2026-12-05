# 01 · Orientation — active events and current evening close before any sale

**Verdict: PASS with F-05 (one-tick observation ghost)** `[source-verified]`

## Surfaces

- `get_observation` → `buildObservationContext` computes `activeEvents`
  (`startTick <= ticks && expiresAtTick >= ticks`) and the tail turns each into
  an `event:<id>` alert (`engine/observe-views.ts:3210-3213,3250-3256`).
- `get_events` (phase `*`): default list adds `eventStage(...)` per record;
  `action=summary` returns `summarizeEventBreadth` rows (stage, magnitude,
  affected systems, plain statement) via
  `tools/registry/events.ts:54-95` — live caller for `summarizeEventBreadth`.
- Staged disclosure: `stagedEventNotices` (called from `createEventSystem`,
  `engine/events.ts:1230`) posts watch/warning notices with `daysUntilOnset`
  and an `enablingTool` derived from affected systems (`events.ts:304-358`) —
  for markets-affecting events that tool is the markets surface.
- The close itself: `get_market_prices` returns `pricesCents` + `lastClose` +
  `spikeMultiplier` (audit 01 stage 01). A bumped close is therefore visible
  numerically even when no spike notice fired (stage 04/F-02).

## Defects

- **Ghost tick (F-05):** observation uses `expiresAtTick >= ticks` (inclusive)
  while `isEventActive` uses `tick < expiresAtTick` (`engine/events.ts:460-471`).
  For exactly one tick after expiry the observation still lists the event as
  active and alerts on it, though the market overlay has already dropped it.
  With `price_spike`'s 1-tick duration this ghost is proportionally large.
- **No spike-specific readout:** nothing in observation explains *why* prices
  jumped (multiplier, source event id). `summarizeEventBreadth` reports event
  magnitude (0.8) but not the applied close multiplier (1.32) — different
  numbers, easy to confuse (stage 03). F-06 proposes surfacing the latter.
