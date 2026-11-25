# Stage 1 — Orientation

Before conversion, the agent needs energy capital/revenue terms and an observable lever. `get_enterprise_status` publishes the full economics table, but the energy opportunity is suppressed on a fresh farm because its relevance scores only when the diversified domain is already active.

## What works

- `get_enterprise_status` returns `energyEconomics` for both technologies (including `paybackYears` and `navDeltaCentsPerAcre`) and `decommissionLiabilityCents` (`src/farmbench/tools/registry/diversification.ts:327-367`), so an agent that calls it can price the contract exactly.
- `energyConversionQuote` (`src/farmbench/engine/diversified-enterprises.ts:156-195`) is a state-derived helper returning capital, annual revenue, cash, line capacity and `affordable`; its inputs are exposed through `get_enterprise_status` and state reads. [[lat.md/enterprise-economics#Diversified enterprises]]
- The conversion rejection explicitly names `borrow_operating_line` and `minStageAcres` (`diversified-enterprises.ts:539-552`), so once the agent attempts the action it gets a recovery path.

## What is broken or missing for an AI agent

- **F-06:** the `energy` opportunity is available on any farm with fields (`src/farmbench/engine/profit-opportunities.ts:434-436`) but scores 0 relevance unless `diversifiedActive` (`:612-615`). The 8-item observed-opportunities slice (`src/farmbench/engine/observe.ts:10,1240-1248`) therefore omits it on the opening farm. [[lat.md/tools#Observations]]
- `buildObservation` has no energy-capacity or contract-term block; daily weather/solar is available through weather reads, but nothing connects it to a potential energy site.
- The design docs describe a flat contract (F-03), so an agent grounded in [[lat.md/enterprise-economics#Diversified enterprises]] will not look for metered settlement.

## How to fix

1. Give `energy` baseline relevance when an uncropped field and affordable staged capital exist, and add an observation opportunity naming both energy tools.
2. Publish an `energySites` projection (technology, acres, capacity, last settlement) in the observation.
3. Rewrite the docs to describe the metered seam.

## Evidence

`src/farmbench/tools/registry/diversification.ts:327-367`; `src/farmbench/engine/diversified-enterprises.ts:156-195,539-552`; `src/farmbench/engine/profit-opportunities.ts:187,434-436,612-615`; `src/farmbench/engine/observe.ts:10,1179-1249`. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]] Probe unavailable (EIO), see F-09.
