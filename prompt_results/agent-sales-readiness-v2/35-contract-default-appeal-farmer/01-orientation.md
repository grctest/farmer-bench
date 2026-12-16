# Stage 1 — Orientation

Question: do observation and market reads expose due collections, buyer reputation and default
markers?

## What works

- **source-verified** `get_market_standing` returns defaults, blacklisted buyers, counterparty standing and direct sales (`src/farmbench/tools/registry/market-channels.ts:437-460`).
- **source-verified** Blacklisted buyers appear in observation with alert rows (`observe-views.ts:1921`, `observe-alerts.ts:3255`), and the standing view exposes `blacklistCause`.
- **source-verified** Scheduled collections are ordinary `scheduled` items and appear in the payable/upcoming views (`obligations-night.ts#upcomingObligationItems` covers scheduled payables; `get_upcoming_obligations`).
- **source-verified** Buyer-default notices (`NOTICE-BUYER-DEFAULT-*`, `NOTICE-BUYER-DEFAULT-WRITE_OFF-*`, `NOTICE-COLLECTION-PENDING-*`) land in the notice inbox.

## What is missing for an agent

- **source-verified** The `buyer_default:<contractId>` application marker is not exposed as a typed status; the agent would only see it in raw applications.
- **source-verified** There is no readout of the 50% haircut terms or the 30-day collection delay on a contract; they are published constants only.
- **source-verified** Nothing in observation says "this deferred-pay contract is at risk of default" or "default is impossible because no writer exists".

Fix: publish per-contract default status, marker presence and appeal eligibility.
