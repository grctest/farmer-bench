# Findings and fixes — price-spike-event farmer

Ranked Critical / High / Medium / Low. No runtime probes were run.

---

## F04-1 — One-tick spike is uncapturable in most phases; armed spikes never capturable

- **Severity:** High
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
- **Exact fix:** give `price_spike` a multi-tick (e.g. 1–4 day) duration, or
  extend `sell_spot` to the spike's active phases (or add a spike-specific sale
  action). At minimum, arm catalog events at a phase the sale tool supports.
- **Positive regression:** arm a `price_spike` on day D, then `sell_spot` during D while it is active settles at the bumped quote (> unshocked close).
- **Negative regression:** after expiry the quote returns to the unshocked close and no further bump is paid.

---

## F04-2 — Spike is a transient per-tick overlay, not a persisted close

- **Severity:** High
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
- **Exact fix:** record the unshocked close in history, or tag overlay records and exclude them from calibration.
- **Positive regression:** forecast error uses the mean-reverting close, not the spike.
- **Negative regression:** the visible current quote still includes the spike while active.
