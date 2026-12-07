# Stage 3: Capability validation

Trace `assertDomainCapabilities` and the capability map: does activation
actually validate the new domain's capabilities at a live mutation boundary?

**Verdict: Not effective.** The gate is called live but is a tautology.

| Field | Evidence |
| --- | --- |
| Tool/schema | No direct tool; runs inside run lifecycle |
| Registration/availability | Called from `createRun` (`engine/facade.ts:220`), `restoreRun` (`facade.ts:280`), and Night/validateAlways `endPhase` (`facade.ts:338`) |
| Handler | `assertDomainCapabilities` (`engine/active-domains.ts:110-118`) |
| Engine mutation | None; throws on a supposed inconsistency |
| Scheduler/Night caller | `endPhase` night close (validate path) |
| Persisted state/invariants | Evaluated beside `assertStateInvariants`; adds no persisted state |
| Observation/alert | Capability map published in observation (`observe.ts:3241`) and alert scan (`observe-alerts.ts:1694`) |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`, `#domainCapabilityMap` |
| Evidence class | source-verified |

## What works

- The gate has real live callers at run creation, restore, and the Night close,
  so it is not an uncalled helper.
- It reads only state, so it cannot be bypassed by a caller-supplied flag.

## What is broken or missing

- For every entry, `enabled` is `activeDomains(state).includes(domain)` and
  `present` is the *same* state predicate used to push that domain in
  `activeDomains` (`active-domains.ts:52-96` vs `11-35`). E.g. livestock:
  `enabled` is `livestock.length > 0`, `present` is `Array.isArray(livestock)`.
  Whenever `enabled` is true, `present` is necessarily true, so the throw at
  `active-domains.ts:113` is unreachable. It cannot distinguish "configured"
  from "misconfigured", contrary to the documented purpose.
- `present` for livestock/apiary is `Array.isArray(...)`, which is always true in
  the core state shape, so the note `no herd state (legacy)` is misleading.
- The map omits `farm` and `bees`, both of which `activeDomains` can return.

## Fix

Give each capability an independent presence predicate that can fail for a
forged/partial seam (for example validate herd records, apiary colony records,
machine records), and add a negative test that constructs a state where a
domain is enabled but its seam is malformed. See F01-1/F01-3/F01-4.
