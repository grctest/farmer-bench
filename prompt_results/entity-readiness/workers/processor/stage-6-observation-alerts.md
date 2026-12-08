# Stage 6: Observation and alerts

**Verdict: PASS.** Processor standing, band and applied multipliers are surfaced on the observation path, with a named enabling tool.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Band disclosed | PASS | `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding` (`src/farmbench/engine/observe-views.ts:1491-1511`) |
| Enabling tool named | PASS | `enablingTool: 'get_market_standing'` (`:1508`) |
| Reputation list | PASS | all counterparties with score/band (`:3699-3708`) |
| Disclosure independent of other entities | PASS | `elevatorScore` is a `number` (`:785-787`) and the reputation graph is pre-seeded, so the `!== undefined` guard at `:1491` is always satisfied (dead guard, not a disclosure risk) | source-verified |
| Hidden standing change | PASS | welfare delta is reflected in the next read of the same key | source-verified |

## Trace

- Public tools: `get_market_standing`, `get_reputation`, observation tail.
- Handler: `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1491-1511`).
- Engine mutation: none.
- Persisted state: reputation record.
- Observation / alert: as matrix.
- Ledger / NAV: none.

## Note

PR-03 was invalidated on the enhancement pass: the elevator guard is dead code, not a hidden-standing path. See `findings-and-fixes.md`.
