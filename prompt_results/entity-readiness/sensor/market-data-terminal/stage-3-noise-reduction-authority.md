# Stage 3 — Noise reduction authority

**Stage verdict: Fully functional.** The terminal's catalog 0.7 multiplier is a live input to price-advice fidelity on `topic=price` reads; it never publishes hidden price truth and cannot be set by a caller.

## Evidence matrix

| Gate | Result | Exact source symbol / lines | Class |
|---|---|---|---|
| Exposed | Pass — the benefit is reachable via `get_advice` (order 54, domain `observe`, phase `'*'`, `readOnly:false`, closed schema at `:247-271`) | `info-advice.ts:235-273`; `registry.ts#providerVisibleTools:968` | source-verified |
| Reachable | Pass — price topic is valid and priced against state truth; cash/hours checked | `info-advice.ts:345-361`, `:511-528`, `:500-510` | source-verified |
| Executed — live caller | Pass | `marketSensorMultiplier` imported at `info-advice.ts:14` and called at `:549`; `info-sensors.ts#marketSensorMultiplier:260-265` → `#sensorNoiseMultiplier:203-220` | source-verified |
| Effective — real fidelity change | Pass | `sensorMultiplier` folds into `fidelityMultiplier` (`info-advice.ts:560-569`), scales `noise` (`:581-597`), and narrows `adviceObservation`'s value/errorBand (`:598-603`) and the pending signal's `noise`/`fidelity` (`:648-665`) | source-verified |
| Hidden price / caller override refused | Pass | `adviceObservation` derives `errorBand` from published accuracy/bias/rounded value and fidelity only, never the realized noise draw (`info-network.ts#adviceObservation:429-468`, `#MIN_ADVICE_ERROR_BAND_MULTIPLIER:402`); `truthObservedAt` is a date label only (`info-advice.ts:322-324`); `get_advice` closed schema has no `noiseMultiplier` key (`:247-271`) and that alias is admitted only for wildlife tools (`input-schema-fallbacks.ts:104-105`) | source-verified |
| Sale cap holds | Pass | signal `capBps` is server-owned `ADVICE_SALE_PRICE_CAP_BPS=100` (`market-advice.ts:65`, delivered at `:409`) and any caller/published cap is clamped down at `:546-551` | source-verified |
| Observable and recoverable | Pass | `get_advice` publishes `observationFidelity`, `marketSensorMultiplier`, `errorBandBeforeSensor`, `errorBandAfterSensor` (`info-advice.ts:773-786`); stale signal alert names `get_advice` (`observe-alerts.ts:3084-3096`) | source-verified |
| Settled / durable | Pass — advisory only; no settlement input | `observation.info` carries `basis:'advisory-projection'`, `settlementInput:false` (`observe.ts:2881-2887`, `:4185-4220`) | source-verified |
| Repeatable | Pass — active expiry shared with info-date algebra | `activeSensors`/`infoNotExpired` (`info-sensors.ts:174-187`); 365-day `infoDate` algebra (`info-state.ts`) | source-verified |

## Complete operational trace

- **Public tool / action and exact schema:** `get_advice` with `topic:'price'`, `source`/`sourceId`, optional `crop_id`, `signalRef`, `adviceReadId`/`read_id`; explicit closed `inputSchema` (`info-advice.ts:247-271`, `additionalProperties:false`) so a caller cannot inject `noiseMultiplier`, a price, a band or a cap.
- **Registration and availability predicate:** `infoAdviceToolEntries:235`, order 54, domain `observe`, phase `'*'`; `readOnly:false` despite the `get_` prefix.
- **Handler:** `info-advice.ts#get_advice:274-787`. For a price topic it derives truth from `adviceTopicTruth`/`marketPrice` (`:524-528`), computes `sensorMultiplier` via `marketSensorMultiplier` (`:545-550`), folds it into a clamped `[0.15,1]` `fidelityMultiplier` (`:560-569`), scales the noise draw (`:581-597`), and produces a provisional noisy observation plus a staged pending request carrying the request-day `groundedValue` (`:648-665`).
- **Engine mutation:** only information records change on the buy read: `adviceReads`, `adviceRequestKeys`, `pendingAdviceRequests`, `adviceVisits` (`info-advice.ts:694-728`); a balanced `professional_fees`/`cash` ledger entry is posted when the visit is paid (`:628-647`).
- **Scheduler / Night caller:** `finance-system.ts:185` calls `market-advice.ts#advanceAdviceNight:355-482`, which resolves due requests into delivered `PriceSignal`s with a server-owned 100 bps cap (`:409`) and stores them under `deliveredSignals`/`lastPriceSignal` (`:433-474`).
- **Persisted state and invariants:** `extendedSystems.infoNetwork.{adviceReads,pendingAdviceRequests,deliveredSignals,lastPriceSignal}`; `MAX_PENDING_ADVICE`, `MAX_DELIVERED_ADVICE_SIGNALS` bound retained records; freshness via `infoNotExpired`/`adviceSignalFresh`.
- **Observation or alert:** `get_advice` sensor/fidelity readouts (`:773-786`), stale-read and stale-signal alerts with `get_advice` as enabling tool (`info-advice.ts:765`, `observe-alerts.ts:3057-3071,3084-3096`); `get_sensors`/`get_info_network` show the active feed (stages 1–2).
- **Ledger and NAV settlement:** none from the fidelity benefit; the advice read may debit `professional_fees`/`cash` once (`:628-647`) and is labelled advisory (`observe.ts:2881-2887`).
- **Exact source symbols:** `src/farmbench/engine/info-sensors.ts#marketSensorMultiplier:260-265`, `#sensorNoiseMultiplier:203-220`, `#publishedSensorNoiseMultiplier:101-105`; `src/farmbench/tools/registry/info-advice.ts#get_advice:235-787` (`:545-550`, `:560-603`, `:773-786`); `src/farmbench/engine/info-network.ts#adviceObservation:429-468`; `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:65`, `#advanceAdviceNight:355`; `src/farmbench/providers/prompt.ts#buildDayPrompt:497` (prompt is built from `cachedObservation` at `:523`).
- **Evidence class:** source-verified; no runtime probe.

## Notes

- `marketSensorMultiplier` passes `fieldId=null`; with `buy_sensor` forcing farm-wide scope to `null` (stage 2), the `sensor.fieldId !== null` skip in `sensorNoiseMultiplier:213` cannot silently disable the installed terminal.
- Prior lead F-01 (drift/recalibration not reaching the market multiplier) is **not re-reported as an open defect**: drift is deliberately scoped to moisture sensors by `sensor-irrigation.ts#RECALIBRABLE_SENSOR_KINDS:271-275`, and the market terminal advertises a static catalog multiplier. It is listed under "Resolved since prior audit" in the findings file.
