# Stage 4 — Decision reach

## Scope

A terminal-derived signal changes a real marketing decision such as a report-day sale timing, and the agent can observe that the feed is active.

## Signal delivery (Night caller)

| Step | Detail | Source |
|---|---|---|
| Stage on read | `get_advice` with `topic: 'price'` creates a pending request carrying `noise`, `fidelity`, `groundedValue`, `subjectId`, `signalRef` | `src/farmbench/tools/registry/info-advice.ts:697-713`; `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` |
| Night resolution | `advanceAdviceNight(state, clock)` resolves due requests on the Night sweep; the caller is `finance-system.ts` line 183 inside the Night system | `src/farmbench/engine/market-advice.ts:394-520`; `src/farmbench/engine/finance-system.ts:183` |
| Delivered signal | `PriceSignal` with `observation` (recomputed from stored noise/fidelity), `capBps: ADVICE_SALE_PRICE_CAP_BPS`, `accuracy`, `signalExpiry`, `standingEffect: 'none'` | `market-advice.ts:440-480` |
| Retention | stored in `deliveredSignals[signalRef]` (bounded to 24, oldest evicted) and `lastPriceSignal` | `market-advice.ts:481-510`; `MAX_DELIVERED_ADVICE_SIGNALS` |
| Freshness | `adviceSignalFresh` uses `infoNotExpired` over `expiresYearIndex/Day` (three days after `dueAt`) | `market-advice.ts:246-253,527-553` |

## Decision consumption (`sell_spot`)

| Gate | Detail | Source |
|---|---|---|
| Argument | `signalRef` is read and resolved via `adviceSaleDecision`; unknown/stale → `UNKNOWN_ID` / `STALE_ADVICE` before any sale | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:149-168`; `market-advice.ts:527-553` |
| Crop grounding | price signal `subjectId` must match the sold crop (`ADVICE_SUBJECT_MISMATCH`) | `markets-tool-sell-spot.ts:169-190` |
| Price effect | `adviceSalePriceMultiplier(signal, enginePrice)` = bounded drift clipped to `capBps` (max `ADVICE_SALE_PRICE_CAP_BPS` = 100 bps), applied to the engine quote (never caller price) | `markets-tool-sell-spot.ts:697-716`; `market-advice.ts:563-600` |
| Memo | sale ledger memo records `signal=<ref> topic=price value=...±...` | `markets-tool-sell-spot.ts:191-195`; `market-advice.ts#adviceSaleMemo` |
| Contract rails | `basis`/`hta` signals are consumed by `sign_marketing_contract` / `price_hta` through `adviceBasisLockDecision` / `adviceHtaDecision` (topic-gated) | `market-advice.ts:620-734`; `src/farmbench/tools/registry/markets.ts:977`; `src/farmbench/engine/marketing-contracts.ts:872` |
| Opportunity | an `advice_sale` opportunity appears when a fresh delivered price signal and saleable inventory exist, pointing at `sell_spot` | `src/farmbench/engine/profit-opportunities.ts:341-347,623-632` |

The effect is engine-capped and direction-bounded: a signal can only move a settled sale inside ±1% of the engine quote, so the terminal improves the information behind a sale decision without becoming a price authority.

## Observability that the feed is active

| Surface | What it shows | Source |
|---|---|---|
| `get_sensors` | installed terminal record (`sensorId`, `noiseMultiplier`, expiry) and the catalog | `info-economy.ts:430-458` |
| `get_info_network` | active sensors and `installedSensorCount` | `info-economy.ts:144-160`; `observe.ts:1625-1636` |
| `get_observation` (and the daily prompt via `buildDayPrompt`) | `info.sensorCoverage.marketNoiseMultiplier` (0.7 when active), the sensor slice, labelled `settlementInput: false` | `src/farmbench/engine/observe.ts:5649-5705`; `src/farmbench/providers/prompt.ts:511` |
| `get_advice` | `marketSensorMultiplier`, `observationFidelity`, `errorBandBeforeSensor`/`errorBandAfterSensor`, and `signalRef`/`dueAt` for the staged signal | `info-advice.ts:800-850` |
| Report rhythm | `manage_markets` status and `get_input_market.marketStatus.rhythm` expose `marketRhythmStatus` (next report day) so an agent can time a read/sale around a report day; `createSession` stamps rhythm on by default | `src/farmbench/engine/market-rhythm.ts:166`; `src/farmbench/tools/registry/markets.ts:2580`; `src/farmbench/runner/dispatcher.ts:425-436` |

Report timing is not hard-wired to the terminal: the terminal improves the price observation, and report days (planting intentions day 90/90 bps, crop progress 190/120, supply-demand 250/180, livestock-on-feed 210/140) move the quote the signal is compared against. The connection is agent-chosen, which is what the stage asks ("such as a report-day sale timing").

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| A paid price read stages a signal delivered on a future due day by the Night sweep | source-verified | `market-advice.ts#makePendingAdviceRequest`, `#advanceAdviceNight`; `finance-system.ts:183` |
| `sell_spot` consumes the signal as a bounded multiplier only | source-verified | `markets-tool-sell-spot.ts:149-195,697-716` |
| The cap is 100 bps and server-owned | source-verified | `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` |
| An `advice_sale` opportunity surfaces when a fresh signal exists | source-verified | `profit-opportunities.ts:623-632` |
| The active feed is visible in observation and via `get_advice` | source-verified | `observe.ts:5680-5705`; `info-advice.ts:827` |
| `market_terminal` reduces advice noise only for the `price` topic | source-verified | `info-advice.ts:577-583` |

## Findings touching this stage

- **F6 (Medium)** — basis/HTA contract-rail signals do not benefit from the terminal, so the "decision reach" is limited to spot sales.

## Outcome

Decision reach is functional for price-led spot sales (source-verified): the terminal-derived signal can change a real sale price up to the published cap and the feed is observable. Contract-rail decisions are not reached (F6).

