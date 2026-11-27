# Stage 1 — Orientation

Before building, the agent needs herd size, power state, digester status and revenue terms. Current source exposes digester counts via `get_enterprise_status`, but the power view is null in the default state and the digester opportunity's availability predicate is looser than the real build gate.

## What works

- `get_enterprise_status` returns `diversified` (events, energy sites, digesters) and `decommissionLiabilityCents` (`src/farmbench/tools/registry/diversification.ts:327-367`), so an agent can see whether a digester exists. [[lat.md/enterprise-economics#Diversified enterprises]]
- Observation publishes a `diversified` view with digester counts (`src/farmbench/engine/observe-views.ts`), and `sales.energyExport` includes `digesterAnnualRevenueCents` derived from `digesterNavDeltaCents()` (`observe-views.ts:722-730`).
- `get_power_status` exposes the raw power seam and `available` (`src/farmbench/tools/registry/operations.ts:731-745`); after an outage report, an agent can see `gridUp:false` and remaining nights.

## What is broken or missing for an AI agent

- **F-02:** with no power seam (`extendedSystems.power` absent in the opening state), `get_power_status` returns `power: null` and `Observation.infrastructure.power` is null; `powerAvailable` still returns `true`, so the agent cannot perceive a passing power state.
- **F-03:** the `digester` opportunity is available when `livestock.length > 0 || fields.length > 0` (`src/farmbench/engine/profit-opportunities.ts:431-433`), while the build gate needs `head >= 100`. Its relevance is 0 until diversified is already active (`:612-615`), hiding it from the 8-item observation slice. [[lat.md/tools#Observations]]
- Revenue/capital terms are available only through `get_enterprise_status`, not in the observation; the agent must know to call that tool.

## How to fix

1. Publish an explicit `powerAvailable` boolean and reason in `Observation.infrastructure`, and seed an observable default power seam.
2. Tighten the digester opportunity to `head >= DIGESTER_MIN_HEAD` and give it baseline relevance when a qualifying herd exists.
3. Include digester capital/annual revenue in the observation's diversified view.

## Evidence

`src/farmbench/tools/registry/diversification.ts:327-367`; `src/farmbench/engine/observe-views.ts:722-730`; `src/farmbench/tools/registry/operations.ts:731-745`; `src/farmbench/engine/profit-opportunities.ts:431-433,612-615`; `src/farmbench/engine/power-system.ts:95-103`. [[lat.md/land-water#Farm utilities]] Probe unavailable (EIO), see F-10.
