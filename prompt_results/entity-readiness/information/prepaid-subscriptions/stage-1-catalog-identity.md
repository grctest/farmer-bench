# Stage 1 — Catalog identity

## Scope

Each of the four feeds in `SUBSCRIPTION_CATALOG` has an id, price, term and
covered source list; a caller-declared feed id or coverage is rejected.

## Outcome

**Source-verified functional.** All four feeds are closed, immutable catalog
rows with explicit `id`, `costCents`, `durationDays`, `coveredSourceIds`,
`noiseMultiplier` and `lagReductionDays`. The public schema cannot set
coverage, price, term or fidelity.

## Trace

| Gate | Evidence |
|---|---|
| Public tool / action | `subscribe` (`tools/registry/info-economy.ts:469`, action `subscribe`, phase `*`); `get_subscriptions` (`:667`, action `get_subscriptions`, phase `*`) |
| Schema | `subscribe.inputSchema` is `additionalProperties:false` with only `subscriptionId` / `subscription` / `subscription_id` / `action` / `noiseMultiplier` / `noise_multiplier`. `noiseMultiplier`/`noise_multiplier` are explicitly rejected with `VALIDATION_ERROR` (`info-economy.ts:507-521`). Coverage is not a declared property. |
| Registration / admission | Included via `infoEconomyToolEntries` → `TOOL_REGISTRY` (`registry.ts:146`); admitted by `isAgentAdmitted` and exposed by `providerVisibleTools`/`exportToolSchemas`; no placeholder or shadow name. Single `subscribe` entry. |
| Availability predicate | `availableToolsForState` allows domain `observe` in every phase (`phase: '*'`); no state/cash gate required to *see* the tool. |
| Handler | `subscribe` invoke closure (`info-economy.ts:481`): `subscriptionDefinition(subscriptionId)` throws `RangeError` on unknown id; handler catches and returns `UNKNOWN_ID` with `available: SUBSCRIPTION_CATALOG.map(id)` (`:579-589`). |
| Catalog / engine symbol | `SUBSCRIPTION_CATALOG` (`engine/info-subscriptions.ts:32`), `subscriptionDefinition` (`:92`), `SubscriptionDefinition` (`:10`) |
| Persisted state | No catalog row is caller-overwritable; purchased record copies catalog fields (`createActiveSubscription`, `:103`). `subscriptionRecords` validated against catalog by `assertSubscriptions` (`invariants-community.ts:300`). |
| Observation / alert | `get_subscriptions` returns `catalogue: SUBSCRIPTION_CATALOG` and per-source `sourceNoiseMultipliers`; `buildObservation` publishes `availableSubscriptions` with `coveredSourceIds`, `durationDays`, `costCents` (`engine/observe.ts:5704`). |
| Ledger / NAV | Not applicable at catalog stage; no mutation. |
| Evidence class | `source-verified` |

## Evidence matrix

| Check | Anchor | Result |
|---|---|---|
| Four feeds, distinct ids | `SUBSCRIPTION_CATALOG` (`info-subscriptions.ts:32-85`) | `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk` |
| Price present | same | 24,000 / 18,000 / 42,000 / 60,000 cents |
| Term present | same | 365 days each |
| Covered source list present | same | `market_analyst`; `paid_weather_service`; `crop_consultant`; `farm_lender` + `equipment_dealer` |
| Caller-declared coverage rejected | `subscribe` schema + `validateToolArgs` (`tool-validation.ts:252`) | `additionalProperties: false`; no coverage property accepted |
| Caller-declared fidelity rejected | `info-economy.ts:507` | explicit `VALIDATION_ERROR` |
| Unknown feed id fails safely | `subscriptionDefinition` (`:92`) + handler catch | `UNKNOWN_ID` + available list |
| Catalog drift caught on load | `assertSubscriptions` | record must match catalog `kind`, `costCents`, `noiseMultiplier`, `lagReductionDays`, `coveredSourceIds` |

## Findings

None at this stage. See `findings-and-fixes.md` F-03 (invariant does not pin
term/expiry) and F-04 (unreachable cap) for related Low gaps.

