# Domains

Checks `assertDomainCapabilities` fails when a dependent system runs without its domain.

## Documented intent
- `lat.md/state-model.md#Active domains`: enabled domain must have configuring state.

## Current source
- `assertDomainCapabilities` is called at `createRun` (`engine/facade.ts:187`) — earlier "unwired" claim is **fixed**. `[source-verified]`.
- `domainCapabilityMap` derives `enabled` from `activeDomains(state)` (itself derived from presence arrays) and `present` from the same arrays, so `enabled && !present` is unreachable for well-formed state. `[source-verified]` (`active-domains.ts:11–33,49–105`).

## Finding
- **IP-5 (still open, Low):** the enablement check is presence-derived, not from an explicit persisted marker. `[source-verified]`.

## Verdict
Reachability: **pass**. Semantic sharpness: **minor gap**.
