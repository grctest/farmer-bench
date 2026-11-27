# Domain capability guard

`assertDomainCapabilities` is now called at run creation; the earlier "unwired and tautological" finding is stale for the live path.

- **S** `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` is imported and invoked by `src/farmbench/engine/facade.ts` at `:187` inside `createRun` and again on restore/phase paths (grep locations `:5,187,247,308`). **STALE:** earlier F-4 claim of zero call sites.
- **S** `#domainCapabilityMap` derives `enabled` from `activeDomains(state)` while `present` checks the same state arrays, so a well-formed state cannot be `enabled && !present`; the guard still mostly catches type-violating seams. Finding IP-5 (Low): define `enabled` from an explicit persisted domain-enablement marker if the guard is meant to catch real misconfiguration.
- **S** `lat.md/state-model.md#Active domains` presents the capability map as a live dependency guard; creation-time enforcement now satisfies the literal claim.
- **R** no domain-disable probe was executed in this pass; the call-site result is source-verified.

Verdict: reachability fixed; semantic sharpness remains low but is not causing invalid state to persist in the audited paths.
