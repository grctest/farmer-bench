# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Price spike applies to every crop, not the affected commodity

- **Where:** `src/farmbench/engine/market-system.ts#createMarketSystem`
  (the `Object.entries(basePrices).map(... * spikeMultiplier)` overlay).
- **Observed:** a `price_spike` event has no crop or commodity field, so while it
  is active the multiplier is applied to all quotes (corn, soybean, flowers,
  cattle, …). An agent can "time" any inventory, and a spike in one commodity
  inflates unrelated markets. That overstates the event and makes the timing
  signal non-specific.
- **Fix:** give the event definition an optional `commodityIds` (or derive from
  `affected_systems` plus a catalog commodity list), filter the overlay to those
  crops, and keep the default (no ids) at the current all-crop behaviour only
  behind an explicit flag so existing hashes are regenerated deliberately.

## F2 (Low) — Spike is a one-day window with no advance tradable alert

- **Where:** `src/farmbench/engine/market-system.ts#priceSpikeLifecycleNotices`;
  `catalog/data/events/events.json` (`duration_ticks: 4`).
- **Observed:** the start notice is emitted when the event is already active and
  the window closes after four ticks; the agent must sell in that same evening.
  `eventStage` supports watch/warning lead-in, but the market spike path does not
  publish a pre-onset alert.
- **Fix:** emit the `watch`/`warning` stage from
  `src/farmbench/engine/events-breadth.ts#eventStage` with an enabling
  `sell_spot` hint before onset, and consider extending `duration_ticks` to 8 so
  there are two evenings to act.

## F3 (Low) — No committed spike-timing probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the event is probabilistic (0.2/year), so many seeds never exercise
  it; there is no artifact showing the bump changes realized proceeds.
- **Fix:** add a paired lens that arms the event deterministically (via
  `arm_disaster_campaign`/`armCatalogEvent` at a fixed day) and sells one arm
  during the spike, the other at the prior close; regenerate with
  `bun run reference:year`.

## Non-findings (checked, no defect)

- Spike overlay reads the unshocked base, so no compounding.
- Ceiling is 1.5 and the applied low-severity magnitude is ~0.24 (+24%).
- Caller prices never settle; stable start/end notices dedupe on replay.
