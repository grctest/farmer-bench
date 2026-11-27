# Stage 1 — Orientation

Persona step: read the active-domain set, each domain's opportunity entries and enabling tools before acting.

## Source-verified

- `Observation.domains` is `activeDomains(state)` (`src/farmbench/engine/observe.ts#buildObservation:2441`); `get_observation` is registered in `tools/registry/observe.ts#observeToolEntries`.
- `Observation.opportunities` is `selectObservedOpportunities(visibleOpportunities)` (`observe.ts:2424`), where `visibleOpportunities = visibleValidatedProfitOpportunities(state)` from `observe-views.ts:3092`. Each entry carries `tool`, `label`, `requires` (`lat.md/tools.md#Observations`).
- `domainCapabilityMap` (`active-domains.ts#domainCapabilityMap`) is used by `observe-alerts.ts:1296` for domain alerts but not emitted into `Observation` itself.
- Constants: `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:58`), `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` (77). `lat.md/tools.md#Observations` says "up to four" — source/doc mismatch.

## Runtime probe (seed 1)

`get_observation` reported `domains:[farm,livestock,machinery,storage]` and `opportunities:8`, confirming the cap is 8 in the live build. No `capabilities` slice was present.

## What works / what is broken

- **Works**: domain set and opportunity entries are visible at orientation; each opportunity names a registered tool.
- **Broken**: capability map (enabled vs present) is not in the observation; an agent cannot detect a domain that is "enabled but not configured" from one tool call. Opportunity cap 8 contradicts docs (4).
- **Fix**: add `capabilities: domainCapabilityMap(state)` to `Observation` and either set the cap to 4 or update `lat.md/tools.md#Observations` to 8. Keep persona-critical reservation behavior unchanged.
