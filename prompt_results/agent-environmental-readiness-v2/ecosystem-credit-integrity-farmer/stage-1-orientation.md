# Stage 1 — Orientation (ecosystem-credit-integrity farmer)

## Design intent

`lat.md/marketing-channels.md#Ecosystem markets` and `lat.md/environmental-systems.md#Environmental readiness integration` require the agent to see enrolled enterprises, credit balances, verification state and NAV treatment before acting.

## Exposed / reachable / functional

- `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts:181`, read-only) returns per-record `creditsIssued`, `status`, `settlementQuoteCents`, `navCents` and a `totalNavCents` using `ecosystemNavCents` (`:191-204`). It is a dedicated orientation tool.
- `buildObservationContext` (`src/farmbench/engine/observe-views.ts:909-944`) publishes `externalities.ecosystemCredits = count of verified records` (`:920-922,932`), and the observation tail has an `ecosystem` slice with records, `verifiedCredits` and `enablingTool:'settle_ecosystem_credits'` (`:733-747`). The old "no ecosystem observation" finding is resolved.
- `observe-alerts.ts:622-637` emits `ecosystem:end` contract-end alerts with `enablingTool:'settle_ecosystem_credits'`; `namedDeadlines` includes the `ecosystem` domain (`observe-views.ts:224`).
- Schemas are enabling: `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment` all have `input-schema-fallbacks.json` entries with `recordId`, `programId`, `fieldId`, `practice`, `acres`, `loggedActions`, `measurementUncertaintyPct`, `reversalPct` (see `tools.*`), and `loggedActions` is typed as an array (`input-schema-fallbacks.ts:677-678`).

## Broken / missing for an AI agent

- `enroll_ecosystem_market_season` (`tools/registry/programs.ts:683`) has no fallback entry; it falls back to generic `['action']` + COMMON keys, which lack camelCase `programId`/`practice`. The primary `enroll_ecosystem_market` tool is fully exposed, so the season shortcut is awkward but not blocking (Low).
- NAV treatment is shown on the read tool but not in `buildObservation`'s `externalities` (only a verified-credit count, not booked cents); the agent may not realize verified-but-unsettled credits already carry NAV value.

## How to fix

Add an `enroll_ecosystem_market_season` fallback entry with `programId`/`practice`/`fieldId`/`acres`, and include `ecosystemNavCents` (booked value) in `buildObservationContext.externalities` alongside the verified count.
