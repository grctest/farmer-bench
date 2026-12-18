# Stage 2 - What it actually does versus what it only records

**Result: Partially functional.** A delivered signal is real and persisted, and
three topics reach a settlement consumer (`price` -> `sell_spot`, `basis` ->
`sign_marketing_contract`, `hta` -> `price_hta`). Four advertised market topics
(`yield`, `options`, `supply_shock`, `buyer_reputation`) are delivered but read by
nothing. The price signal is a request-day snapshot applied against the sale-day
quote, so its applied sign is not a forecast of the sale day.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 2.1 | A paid read stages a pending request and returns an immediate observation explicitly labeled `decisionUsable: false`; only the delayed `signalRef` is a decision input. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 648-681, 729-762; `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` lines 314-352 | Pass |
| 2.2 | The signal is persisted at Night and bounded: `deliveredSignals` capped at 24, `adviceReads` at 16, pending at 24. | source-verified | `src/farmbench/engine/market-advice.ts` lines 53-57, 355-482; `src/farmbench/engine/info-state.ts` lines 205-245 | Pass |
| 2.3 | Price truth is snapshotted at request time (`groundedValue`) and delivered as the observation; `truthObservedAt` publishes the snapshot date separately from the delivery `observedAt`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 659-664; `src/farmbench/engine/market-advice.ts` lines 372-395, 393-395 | Pass (design), see MA-105 |
| 2.4 | `sell_spot` consumes a fresh price signal and applies a multiplier bounded by `ADVICE_SALE_PRICE_CAP_BPS = 100`; the cap is server-owned and echoed. | source-verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 154-193, 698-719, 918-919; `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` lines 521-555 | Pass (bounded) |
| 2.5 | Basis signals price the basis term of a basis contract and HTA signals set the locked HTA price; both are topic- and crop-gated before state changes. | source-verified | `src/farmbench/tools/registry/markets.ts` lines 523-586, 622-626, 664-674; `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` lines 726-829; committed tests `tests/market-advice-settlement.test.ts` lines 228-276 | Pass |
| 2.6 | `options` advice has no consumer: no options tool accepts `signalRef`, and `adviceSalePriceMultiplier` returns 1 for non-price topics. | source-verified | `src/farmbench/engine/market-advice.ts` lines 33-41, 271-282, 521-525; grep `signalRef` under `src/farmbench/tools` finds no options rail | Fail (MA-104, High) |
| 2.7 | `supply_shock` advice has no consumer: `supplyShockReadContext` is an advisory read and no ordering/settlement path reads the delivered signal. | source-verified | `src/farmbench/engine/market-advice.ts` lines 283-292; `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext`; `lat.md/events-markets.md` ("Cash bids and supplyShockReadContext remain advisory") | Fail (MA-104, High) |
| 2.8 | `buyer_reputation` advice has no consumer: it reads `reputationReport` and publishes a band, but no sale, negotiation or standing path reads the signal. | source-verified | `src/farmbench/engine/market-advice.ts` lines 293-303; `src/farmbench/engine/reputation.ts#reputationReport` lines 460-490; no consumer in grep | Fail (MA-104, High) |
| 2.9 | `yield` advice has no consumer either; its truth is an abstract `cumulativeQuality x acres` sum with no settlement path. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 529-538; `src/farmbench/engine/market-advice.ts` lines 244-252 | Fail (MA-104, High) |
| 2.10 | Accuracy and bias shape the read: bias shifts the value by `truth * bias`, accuracy scales the noise spread `1 - accuracy`. | source-verified | `src/farmbench/engine/info-network.ts#adviceObservation` lines 429-468 (formula 442-446) | Pass |
| 2.11 | The applied multiplier is `clamp(value / currentPrice - 1, +/- cap)`. With no market move, analyst drift is `0.10 + 0.4n`, `n` in `[-0.575, 0.575]`: P(+1% cap) ~ 69.6%, P(-1% floor) ~ 26.1%, E ~ +0.435%. | source-verified (source-derived arithmetic) | `adviceObservation`; `adviceQualityMultiplier` = (`0.60 - 0.10`) = 0.5 (info-network.ts:490-498); staleness `1 + 1 x 0.15` (info-advice.ts:580); `adviceSalePriceMultiplier` (market-advice.ts:533-555) | Material, see MA-105/MA-106 |
| 2.12 | After a +20% market rally since the request the same signal drifts to about -8% before clamping, so ~70% of draws settle at the -1% floor; after a fall it is a bonus. The snapshot, not the sale-day price, is the anchor. | source-verified (source-derived arithmetic) | `adviceSalePriceMultiplier` lines 552-554; `truthObservedAt` snapshot lines 393-395 | Fail (MA-105, Medium) |
| 2.13 | The documented meaning of `accuracy` ("probability that the source's read is directionally right") is not implemented as a hit rate: there is no direction draw and no hit/miss record; accuracy only scales noise. | source-verified | `src/farmbench/engine/info-network.ts` lines 25-26 versus 442-446 | Fail (MA-106, Medium) |

## Topic-to-consumer map (current source)

| Topic | Grounded truth | Delivered signal | Real consumer |
|---|---|---|---|
| `price` | request-day market price (snapshot) | yes | `sell_spot` (<= +/-1%) |
| `basis` | `min(basisMax, price x 2% + basis fee)` | yes | `sign_marketing_contract` basis term |
| `hta` | `price + HTA lock fee` | yes | `price_hta` locked price (<= +/-1%) |
| `options` | `price + min-price premium + service fee` | yes | **none** |
| `supply_shock` | `price x live shock multiplier` | yes | **none** |
| `yield` | `sum(stand quality x acres)` | yes | **none** |
| `buyer_reputation` | elevator reputation score + band | yes | **none** (display only) |
| `weather`/`heat`/`cold`/`storm`/`frost` | seeded weather truth | only from `paid_weather_service` | work-order gate for storm/heat |
| `equipment` | first catalog machine price / 100 | recommendation only from `equipment_dealer` | `buy_machine` via `adviceReadId` |

Market reports (`MARKET_REPORTS` in `src/farmbench/engine/market-rhythm.ts`) are a
separate opt-in system reached through `manage_markets`; they are not produced or
consumed by the analyst. Price spikes enter the analyst's read only through the
market quote it samples (`marketPrice`), the same quote the evening close writes.

## Full trace

1. **Public surface.** `get_advice {source, topic, crop_id}`; later
   `sell_spot {crop, quantity, signalRef}`, `sign_marketing_contract {type:
   'basis', signalRef}`, `price_hta {contractId, signalRef}`.
2. **Registration/availability.** `get_advice` phase `*`; `sell_spot` phase `E`;
   contract and HTA rails phase `M/A/E`.
3. **Handler.** `get_advice` resolves source/topic/crop, dedupes, checks cash and
   owner hours, computes truth + noise + observation, posts the fee, stages the
   pending request and records the read.
4. **Engine mutation.** Cash down by the fee; `pendingAdviceRequests`,
   `adviceRequestKeys`, `adviceReads`, `adviceOwnerHoursToday` grow.
5. **Scheduler/Night caller.** `advanceAdviceNight` in the Night finance composer
   (`src/farmbench/engine/finance-system.ts` line 185) resolves due requests into
   `deliveredSignals` and `lastPriceSignal`.
6. **Persisted state and invariants.** `assertAdviceState` validates bounded
   collections, unique pending ids, `lastPriceSignal` and counters
   (`src/farmbench/engine/state/invariants-extra.ts` lines 1482-1561, called from
   `invariants.ts` line 199).
7. **Observation/alert.** `adviceSignalView`, the sales observation slice,
   `adviceAlerts` and the stale-signal alert publish the two clocks, cap,
   accuracy and standing neutrality.
8. **Ledger/NAV settlement.** Fee debits `professional_fees` and credits `cash`
   (`src/farmbench/engine/ledger.ts` line 117, `postLedgerEntry` line 150); the
   sale settles at `baseEffectivePrice x multiplier`; NAV moves with cash.
9. **Repeat.** One signal can be re-used for several sales until
   `signalExpiry`; there is no once-key on the signal itself.

## Findings in this stage

- **MA-104 (High)** - four advertised market topics have no settlement or
  decision consumer (basis and HTA are verified wired).
- **MA-105 (Medium)** - snapshot anchor applied against the sale-day quote.
- **MA-106 (Medium)** - accuracy label not implemented as directional accuracy.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass (pending -> Night -> delivered signal) |
| Effective | Partial: price/basis/HTA yes; yield/options/supply_shock/buyer_reputation no |
| Observable and recoverable | Pass (two clocks, cap, accuracy, alerts) |
| Settled and durable | Pass for the fee; signal bounded and dated |
| Repeatable and economical | Partial, see stage 12 |

## Stage verdict

Partially functional. The read is real, persisted, bounded and reaches three
settlement rails, but half the advertised market topics only record a message,
and the price bridge's economic sign is driven by a request-day snapshot plus the
source bias rather than by a sale-day forecast.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
