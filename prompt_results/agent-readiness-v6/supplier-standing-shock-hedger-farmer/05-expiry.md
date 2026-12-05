# Stage 5 — Expiry

Gate: a past shock no longer affects quotes; supplier standing effect persists honestly.
Verdict: **PARTIAL** (quote/order paths filter by clock; one raw-records caller and a
frequency-tier loss remain — SUP-06, SUP-07).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `get_input_market` (quote), `order_input`, fuel quotes via `dieselQuoteCentsPerL` |
| Registration / availability | Quote/order handlers compute `activeSupplyShocks(records, clock)` first (`markets.ts:1686`, `input-market.ts:710`, `machinery.ts:1337`) |
| Handler | Tick systems advance/expire shocks (Stage 2); expired records flip to `status:'expired'` via `expireSupplyShocks` (`supply-shocks.ts:96`) and stop matching `status==='active'` checks |
| Engine mutation | `supplyShockExpired` (`:73`, `day >= expiresDay`); `SUPPLY_SHOCK_EXPIRED` notice once (`:616`) |
| Scheduler / Night caller | `advanceSupplyShocks` runs on market/supply ticks; `lastUpdateYearIndex` prevents same-year double-roll between the two advance call sites |
| Persisted state / invariants | Expired records retained with status; standing markers/reputation persist across expiry (no reset) |
| Observation | `activeShocks` in quote payload excludes expired; notices above |
| Ledger / NAV | Post-expiry orders price/fill at unshocked terms through the same code paths |
| Exact symbols | `activeSupplyShocks`, `expireSupplyShocks`, `supplyShockExpired`, `shockFrequencyMultiplierFor` (`run-config.ts:375`) |

**Reality:** expiry works where callers filter by clock. Two defects remain:
`postWorkOrderCosts` passes raw records to `supplyShockPriceMultiplier` with no clock
filter (`scheduler/index.ts:1872` — helpers take no clock, status-only), relying on tick
ordering to have flipped status first (SUP-07); and hard/stress shock frequency is lost
because `advanceSupplyShocks` reads the stored multiplier (clamped ≤1) or 1, never
`shockFrequencyMultiplierFor` (hard 1.5 / stress 2.5), while `systems.ts` passes no
frequency at all (SUP-06). Standard difficulty (=1) is unaffected.
