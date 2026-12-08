# Findings and fixes — price-spike-event farmer

Ranked Critical / High / Medium / Low. No runtime probes were run.

---

## F04-1 (High -> Medium) — One-tick spike is uncapturable via `sell_spot`; armed spikes are capturable through M/A/E outlets

- **Severity:** High -> Medium (partial mechanic, not a dead capability)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/catalog/data/events/events.json` (`price_spike`
  `duration_ticks: 1`, line 36); `src/farmbench/engine/events.ts#armCatalogEvent`
  (`events.ts:366-382`, morning start); `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  (`phase: 'E'`, line 129).
- **Why it matters:** the persona exists to "sell into the spike", but the
  spike window is a single phase and the only spot sale tool is evening-only.
  An armed spike (the deterministic reachability path) starts in the morning
  and is gone before any evening sale. Most random spikes also land outside
  evening. The advertised capability is effectively dead.
- **Re-verified:** duration 1 (`events.json:36`), morning start (`events.ts:366-382`), `sell_spot`
  phase `E` (`markets-tool-sell-spot.ts:129`), `isEventActive` is `start <= tick < expires`
  (`events.ts:460-471`) (source-verified).
- **Correction:** the conclusion "armed spikes never capturable" is wrong outside `sell_spot`.
  When a spike expires, `stepMarketPrices` is a no-op outside evening (`markets.ts:511-514`) and
  `createMarketSystem` keeps `steppedMarket.pricesCents` while the multiplier is 1
  (`market-system.ts:369-389`), so the bumped quote lingers until the next evening close.
  `sell_direct` is `M/A/E` (`market-channels.ts:412-415`) and prices grain from
  `marketPrice(market, ...)` (`market-channels.ts:1052-1060`), so an armed morning spike can be
  sold into during the afternoon. `sell_spot` itself remains unable to capture morning spikes, so
  this is a partial mechanic rather than a dead one.
- **Exact fix:** give `price_spike` a multi-tick (e.g. 1–4 day) duration, or
  extend `sell_spot` to the spike's active phases (or add a spike-specific sale
  action). At minimum, arm catalog events at a phase the sale tool supports.
- **Improved fix:** prefer a multi-tick duration over widening `sell_spot`, whose `E` gate is
  shared by several outlets and mechanics; widening it has a much larger regression surface. If
  the duration stays 1, document the M/A/E direct-channel capture path instead of declaring the
  event dead. Note this collides with `F04-2`: clearing the overlay at expiry would remove the
  afternoon capture path, so the two fixes must be decided together.
- **Positive regression:** arm a `price_spike` on day D, then `sell_spot` during D while it is active settles at the bumped quote (> unshocked close).
- **Negative regression:** after the next evening close the quote returns to the unshocked close and no further bump is paid (the original "after expiry" wording is wrong: the overlay survives until the evening recompute, see the correction).

---

## F04-2 (High -> Medium) — Spike is an overlay, not a persisted close, and it outlives the event

- **Severity:** High -> Medium (hidden state; the economic effect is not lost)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts#createMarketSystem`
  (`market-system.ts:369-383`) vs `src/farmbench/engine/markets.ts#stepMarketPrices`
  (`markets.ts:534`, `566-571`).
- **Why it matters:** `stepMarketPrices` never sees events; the multiplier is
  applied afterward to `pricesCents` while `basePricesCents` stays unshocked.
  On expiry the quote reverts, and the `MA`/`M` close history only keeps the
  overlay if a close was recorded during the window. The prompt's premise that
  `stepMarketPrices` writes a new evening close for a spike is false, and
  forecast calibration can ingest a transient overlay as a realized close.
- **Re-verified:** `stepMarketPrices` still has no event input and returns early
  outside evening (`markets.ts:511-514`); it writes `pricesCents`/`basePricesCents`/
  `lastClose` together (`markets.ts:566-571`); the overlay is applied afterward
  (`market-system.ts:341-389`) (source-verified).
- **Correction:** "on expiry the quote reverts" is false. Outside evening the stepper returns the
  state unchanged, and with `spikeMultiplier` back to 1 the system keeps
  `steppedMarket.pricesCents` (`market-system.ts:371-383`), so the bumped quote persists until the
  next evening recompute (for an evening spike: through the whole night; for a morning spike:
  through the afternoon). `spikeMultiplier` and `isEventActive` report no spike while
  `pricesCents` is still bumped - a real observation/state mismatch. This is also why the
  afternoon direct-sale capture in `F04-1` exists. Overlaps `F04-5` (history contamination).
- **Exact fix:** apply the spike inside the close computation (a persisted
  `eventMultiplier` on the close), or persist an explicit `spikeActiveUntilTick`
  and exclude overlaid closes from `recordMarketClose`/forecast history.
- **Positive regression:** `closeHistory` for the spike day stores either the unshocked close or a record tagged `spikeApplied: true`, never an untagged overlay.
- **Negative regression:** `basePricesCents` remains the pure mean-reverting path and replays identically with the event disabled.

---

## F04-3 — Reachable spike magnitude (1.32×) is far below the 1.5 ceiling

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:357-368`,
  `src/farmbench/engine/events-breadth.ts:28`, `56-77`,
  `src/farmbench/engine/events.ts:447-456`.
- **Why it matters:** `eventMagnitude('price_spike','low')` uses the band
  midpoint 0.8 and `eventSeverityMagnitude` uses 0.4 for `low`, giving
  `rawMagnitude = 0.32` and a 1.32× multiplier; the 1.5 ceiling (max +50%) is
  unreachable for the catalog spike. A campaign spike's `rawSeverity` is
  ignored entirely, so a severe staged spike prices the same as a mild one.
- **Re-verified:** band `price_spike: { low: 0.45, high: 1.15 }`
  (`events-breadth.ts:28`), midpoint at `:62-67`, ceiling 1.5 at `:77`, severity 0.4 at
  `events.ts:438-444`; the market system still calls `eventMagnitude('price_spike','low')` with
  no `rawSeverity` and `eventSeverityMagnitude(event)` without it
  (`market-system.ts:357-358`) although campaign events carry `rawSeverity`
  (`events.ts:895`) (source-verified).
- **Exact fix:** pass the event's `rawSeverity`/`impactBandMidpoint` into
  `eventMagnitude` and use a per-event severity that reflects the band, so the
  multiplier can approach the ceiling when warranted.
- **Positive regression:** a high-rawSeverity campaign `price_spike` yields a larger multiplier than a low one, both ≤ 1.5.
- **Negative regression:** the multiplier never exceeds `EVENT_MAGNITUDE_CEILING`.

---

## F04-4 — `PRICE_SPIKE_CLOSE` notice only fires on an evening close

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:394-412` (guarded by
  `newClose`, `348-352`).
- **Why it matters:** a spike that activates on a non-evening phase applies the
  multiplier but emits no notice, so the agent's observation misses it even
  though the quote moved. Combined with F04-1, the agent is often not told.
- **Re-verified:** notice still guarded by `priceSpike && newClose`
  (`market-system.ts:394`), with `newClose` true only on the evening step
  (`market-system.ts:348-352`) (source-verified).
- **Exact fix:** emit the notice on spike activation (and expiry) regardless of
  phase, including the multiplier and affected crops.
- **Positive regression:** a spike armed in the morning produces a notice that same tick.
- **Negative regression:** the notice is not duplicated every tick while active (once on activation).

---

## F04-5 — Spike overlay can leak into forecast-verification history

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:384-389` calling
  `recordMarketClose` on the overlaid `marketAfterEvent`.
- **Why it matters:** `recordMarketClose` stores `pricesCents` (which include the spike) as the realized close used by `forecastCalibrationReport` (`marketing-channels.md:59`), so a transient overlay is scored as a real close.
- **Re-verified:** `recordMarketClose(marketAfterEvent, ...)` still runs on the overlaid market (`market-system.ts:384-389`) and `recordMarketClose` copies `market.pricesCents` into history (`markets.ts:78-94`); calibration reads that history through `cachedPriceResolver` (`marketing-plan.ts:126-151`) (source-verified).
- **Exact fix:** record the unshocked close in history, or tag overlay records and exclude them from calibration.
- **Positive regression:** forecast error uses the mean-reverting close, not the spike.
- **Negative regression:** the visible current quote still includes the spike while active.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| F04-1 | Corrected (High -> Medium) | `events.json:36`; `events.ts:366-382`, `:460-471`; `markets-tool-sell-spot.ts:129`; capture via `market-channels.ts:412-415`, `:1052-1060` |
| F04-2 | Corrected (High -> Medium) | `markets.ts:511-514`, `:566-571`; `market-system.ts:341-389` (overlay persists past expiry) |
| F04-3 | Confirmed (Medium) | `events-breadth.ts:28`, `:62-67`, `:77`; `events.ts:438-444`, `:895`; `market-system.ts:357-358` |
| F04-4 | Confirmed (Low) | `market-system.ts:348-352`, `:394-412` |
| F04-5 | Confirmed (Low) | `market-system.ts:384-389`; `markets.ts:78-94`; `marketing-plan.ts:126-151` |

Counts: confirmed 3, corrected 2, invalidated 0, superseded 0, needs-runtime 0, new 0.
Severity after the pass: Critical 0, High 0, Medium 3, Low 2. All evidence is source-verified;
runtime not re-probed.
