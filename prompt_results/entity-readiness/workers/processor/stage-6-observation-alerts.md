# Stage 6: Observation and alerts

**Verdict: PASS.** Processor standing, band and applied multipliers are surfaced on the observation path, with a named enabling tool.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Band disclosed | PASS | `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding` (`src/farmbench/engine/observe-views.ts:1491-1511`) |
| Enabling tool named | PASS | `enablingTool: 'get_market_standing'` (`:1508`) |
| Reputation list | PASS | all counterparties with score/band (`:3699-3708`) |
| Disclosure independent of other entities | PARTIAL | buyer terms are only built when `elevatorScore !== undefined && counterparties.length > 0` (`:1491`) | source-verified |
| Hidden standing change | PASS | welfare delta is reflected in the next read of the same key | source-verified |

## Trace

- Public tools: `get_market_standing`, `get_reputation`, observation tail.
- Handler: `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1491-1511`).
- Engine mutation: none.
- Persisted state: reputation record.
- Observation / alert: as matrix.
- Ledger / NAV: none.

## Note

See PR-03.
