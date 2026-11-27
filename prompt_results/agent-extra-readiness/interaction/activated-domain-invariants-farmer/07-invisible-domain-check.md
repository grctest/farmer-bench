# Stage 7 — Invisible-domain check

Persona step: flag any active domain stored in state but lacking a validator, opportunity or night effect.

## Source-verified findings

- **No fully invisible domain**: all eight real domains map to at least one validator in `assertStateInvariants`, at least one `PROFIT_OPPORTUNITIES` lever, and some night/tick effect (matrix in stage 6).
- **Partially invisible `bees`**: `activeDomains` activates `bees` (`active-domains.ts:17`), but `domainCapabilityMap` has no `bees` row (49–107), no `assertBeesState` is named in `assertStateInvariants`, and the `bees` opportunity shares the `apiary` lever. The agent sees the domain string but cannot inspect a bee-specific capability or validation outcome.
- **Mis-advertised `digester`, `pond`, `bootstrap_machine`**: their `opportunityAvailable` gates (`profit-opportunities.ts:481-482,510,492`) ignore the proving assets, so an inactive domain can appear "active" by opportunity while `activeDomains` correctly omits it — an inverse invisibility (phantom activation).
- **Night-automation visibility**: nothing in `Observation` tells the agent which tick systems operate on a domain at night; `runNightAutomations` emits `AUTOMATION_EXECUTED`/`AUTOMATION_RULE_ADVISORY` notices only for rules, not for implicit domain night passes.

## Runtime probe (seed 1)

Pivot probe created `B-001`; `activeDomains` showed `bees` while `domainCapabilityMap` had no bees row. No digester/pond/machinery-only activation probe was run; those findings are source-verified.

## Fix

1. Add `bees` capability + `assertBeesState` (stage 3 fix).
2. Tighten opportunity gates (stage 4 fix).
3. Add a `nightEffects` map to `Observation` keyed by active domain, populated from a static registry of tick-system names, so the agent can see coverage rather than infer it.
