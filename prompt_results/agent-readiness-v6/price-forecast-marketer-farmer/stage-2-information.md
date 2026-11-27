# Stage 2 — Information (price-forecast marketer farmer)

**Stage verdict: Partially functional.** Advice, sensors, subscriptions and information value are all registered and live. A delivered price signal influences `sell_spot` within a ±100 bps cap, but forecast-specific accuracy is not the input; paid reads are delayed, dated and noisy.

**Recorded context (not probed):** seed example `1`, ruleset `standard`, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_advice` topic=price | `topic`, `source`/`sourceId`, `signalRef`, `adviceReadId`/`read_id`, `crop_id`; 13 topics | `infoAdviceToolEntries` `src/farmbench/tools/registry/info-advice.ts:201`, order from tool-catalog | paid read stages a delayed signal; `adviceObservation` (`src/farmbench/engine/info-network.ts:315`) returns rounded value + coarse band from published bias/accuracy only; `MIN_ADVICE_ERROR_BAND_MULTIPLIER` 0.15 | signal delivers at `dueAt`; `sell_spot` applies `adviceSalePriceMultiplier` (`src/farmbench/engine/market-advice.ts:438`) bounded by `ADVICE_SALE_PRICE_CAP_BPS`=100 | `STALE_ADVICE` on retained reads; `enablingTool` hints | source-verified |
| `buy_sensor`, `subscribe`, `get_subscriptions` | ids, tier, `topic` | `infoEconomyToolEntries` `src/farmbench/tools/registry/info-economy.ts:255`, orders 55–60 | debit cash/owner hours, persist sensor/subscription seam; `sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:161`), `subscriptionNoiseMultiplier` (`src/farmbench/engine/info-subscriptions.ts:151`) tighten fidelity | fidelity affects delayed read band, not hidden truth | status reads expose installed assets | source-verified |
| `get_value_of_information` | read | `infoValueToolEntries` `src/farmbench/tools/registry/info-value.ts:34` | calls `forecastCalibrationReport` (:109) – descriptive portfolio summary | no settlement consumer | description states "descriptive only" | source-verified |

## Complete trace

All five tools resolve to exactly one registry entry through the group arrays consumed by `TOOL_REGISTRY`. `get_advice` declares a closed `inputSchema` with `additionalProperties:false` and explicit aliases (`adviceReadId`/`read_id`), which is why alias parity is source-verified. The paid read is correctly non-`readOnly` despite its `get_` name. `adviceObservation` deliberately derives its error band from published bias/accuracy plus a 0.25-unit rounded value, never from the noise draw, so the hidden truth is not algebraically recoverable (see `lat.md/remediation-state.md` Economy section). `adviceConflictDiscount` discounts conflicted sources; sensor/subscription fidelity lowers the band only down to the 0.15 floor.

The material live seam is `market-advice.ts#adviceSalePriceMultiplier`, imported and called by `src/farmbench/tools/registry/markets-tool-sell-spot.ts:42,570`. A delivered `topic=price` signal can therefore move a spot quote by at most 1% of the engine price; stale or unknown references are refused before reaching this helper. This changes the dated blanket claim "information never touches a sale" into a narrower, bounded exception. Nothing in this path reads `forecastCalibrationReport` accuracy, so the persona's forecast edge still does not drive the tilt.

## Findings raised in this stage

- No new defect. `get_value_of_information` is explicitly descriptive; that is honest labeling, not a broken loop.
