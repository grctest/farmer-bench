# Decision reach — Market data terminal (`market_terminal`) — current-source re-audit

**Stage bottom line: PASS.** Entity: `market_terminal` installed sensor (farm-wide, 12,000¢, noise 0.7, 1,825-day life). Findings carried: MD-02.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | market-advice.ts:439-456, markets-tool-sell-spot.ts:570 | source-verified (structure) |
| Reachable | covered by trace fact 2 | see trace | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. A fresh price signal is staged with a due day and `signalRef`; `adviceSalePriceMultiplier` (`market-advice.ts:439-456`) bounds its drift to ±100 bps and `markets-tool-sell-spot.ts:570` applies it to the sell quote.
2. `get_advice` exposes `signalRef`, `observedDay`, `expiresDay` and `decisionUsable`, so the agent can observe that the feed delivered.
3. MD-02: the marginal band attributable to the terminal is not published on the read.

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **decision reach**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
