# Stage 2 — What it actually does versus what it only records

**Gate verdict:** Executed = pass for the read, **Effective = fail**. **Stage: not functional** for the weather service.

## Question

Does the paid read change a real work decision, or only return a message/value? Do forecasts and work windows from the handler feed a work-order gate, and does a low-quality forecast flip a plant/spray/harvest decision?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Handler produces a forecast / work window / heat-cold index / storm-frost alert | **Does not hold** — produces only a noisy scalar `AdviceObservation` | `info-advice.ts#invoke:142-204,253-271`; `info-network.ts#AdviceObservation:274-287` | source-verified |
| `topic='weather'` returns weather truth | **Does not hold** — truth = `state.finance.cashCents / 100` (falls through `price`/`yield` branches) | `info-advice.ts:142-154` | source-verified |
| Multiplier chain applied | Holds, but only to noise | `info-advice.ts:162-185`; `info-network.ts#adviceQualityMultiplier:350-358` | source-verified |
| Work-order gate consumes advice | **Does not hold** — gates derive from cached seed flags and actual weather | `work-windows.ts#workWindowForDay:50-77,#workWindowGate:183-201`; `weather.ts#frostHarvestGate:1203-1247`; `registry/scheduler.ts:1249,1317`; `registry-work-orders.ts:219`; `registry-work-order-harvest.ts:248` | source-verified |
| A poor roll changes a decision | **Does not hold** — no consumer of `adviceObservation.value` outside the tool response | grep `adviceObservation` → only `info-advice.ts:204`; no `adviceReads` seam | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `get_advice(source, topic)`; schema admits `source`, `topic`; no `topic` enum | `info-advice.ts:48-53,142`; `input-schema-fallbacks.json#get_advice` | source-verified |
| Registration / availability | One entry, phase `*`, always available | `info-advice.ts:44-52`; `registry.ts#availableToolsForState:498-517` | source-verified |
| Handler | Truth selection only handles `price`/`yield`; `weather` and all else use cash/100; noise scaled by fidelity × staleness | `info-advice.ts:142-204` | source-verified |
| Engine mutation | Ledger posting, `adviceVisits += 1`, `workedHoursToday += 0`; no weather/crop/work-order write | `info-advice.ts:205-252` | source-verified |
| Scheduler / Night caller | None for advice; work windows cached nightly by `advanceWorkWindowNight` from run seed, independent of subscription | `labor-system.ts:601`; `work-windows.ts:104-119` | source-verified |
| Persisted state / invariants | Only visit counter; `lastForecast*` fields unwritten (no producer) | `info-advice.ts:249`; `state/types.ts:235-236`; `invariants-sensing-marketing-water.ts:570` | source-verified |
| Observation / alert | `data.observation` value/errorBand/accuracy/bias; no gate or enabling tool | `info-advice.ts:253-271`; `workWindowAlerts:221-256` (separate seam) | source-verified |
| Ledger / NAV settlement | 2,000¢ fee once per uncached call; NAV via cash | `info-advice.ts:208-224`; `scoring.ts:508` | source-verified |

## Findings

- **PWS-01 (Critical)**: `topic='weather'` is not a weather forecast — it reports a noisy cash balance with a weather-station noise multiplier. The paid service's headline output does not exist.
- **PWS-03 (Critical)**: no work-order gate, scheduler, settlement or scoring path consumes `get_advice`; the fidelity chain is decision-cosmetic. Historical analogues: `information-roi-farmer` F1/F2, `subscription-timeliness-farmer` F2.
- **PWS-07 (Medium)**: `adviceObservation` derives `errorBand` from published parameters, never from the fidelity multiplier, so the paid precision benefit is invisible in the returned band.

Runtime: **not re-probed**; a fixed-seed A/B of subscribed vs unsubscribed work orders was not run. Source caller analysis alone establishes the missing consumer.
