# Stage 2: Discovery and interaction

**Verdict: PASS.** The agent discovers processor standing in buyer terms and interacts through the public `send_to_processing` outlet.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Discoverable | PASS | `buyerTerms.processorStandingKey`, multipliers and band (`src/farmbench/engine/observe-views.ts:1491-1511`); `get_reputation` (`src/farmbench/tools/registry/community.ts:449-458`) |
| Public interaction | PASS | `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1301-1341`) |
| Phase/availability | PASS | phase `M/A/E`; processor slot capacity gates `pickupDay` (`:1469-1499`) |
| Preconditions | PASS | herd, species, head count, weight, grade, welfare, transport, certificate, quarantine/withdrawal gates (`:1327-1711`) |
| Enabling tool disclosed | PASS | `get_market_standing` named in buyer terms (`src/farmbench/engine/observe-views.ts:1508`) |

## Trace

- Public tool/action and schema: `send_to_processing` (`species`, `herdId`, `headCount`, `pickupDay`, transport fields).
- Handler: the invoke closure (`src/farmbench/tools/registry/markets.ts:1310-1830`).
- Engine mutation: herd head removal, receivable booking, standing update.
- Scheduler / Night caller: receivable collected on the pickup day (`:1757-1768`).
- Persisted state: `scheduled` processing item, `processorSlotLedger`, `processorDeliveryUsage`.
- Observation / alert: buyer terms.
- Ledger / NAV: receivable + livestock sale credit (`:1769-1788`).
