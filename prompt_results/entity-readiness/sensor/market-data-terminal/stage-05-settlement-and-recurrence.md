# Settlement and recurrence — Market data terminal (`market_terminal`) — current-source re-audit

**Stage bottom line: PARTIAL (MD-03).** Entity: `market_terminal` installed sensor (farm-wide, 12,000¢, noise 0.7, 1,825-day life). Findings carried: MD-03.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | info-economy.ts:346-352, info-sensors.ts:144-158 | source-verified (structure) |
| Reachable | covered by trace fact 2 | info-sensors.ts:224-235, scoring.ts:236 | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | not re-probed (no authorized runtime probe) | see trace | source-verified (structure) |
| Observable / recoverable | not re-probed (no authorized runtime probe) | see trace | source-verified (structure) |
| Settled / durable | not re-probed (no authorized runtime probe) | see trace | source-verified (structure) |
| Repeatable / economical | not re-probed (no authorized runtime probe) | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. One purchase posts one cash/ledger entry (`info-economy.ts:346-352`); active expiry uses `infoNotExpired` on the shared 365-day algebra (`info-sensors.ts:144-158`).
2. `sensorResidualCents` maps the public `imagery` alias to the terminal catalog cost (`info-sensors.ts:224-235`), used once for active sensors at `scoring.ts:236` (MD-03 alias dependency).
3. The device never becomes a price authority: sale pricing still reads the engine quote and applies only the capped advice multiplier. No year-boundary runtime probe was authorized.

## Verdict for this stage

PARTIAL (MD-03). All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **settlement and recurrence**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
