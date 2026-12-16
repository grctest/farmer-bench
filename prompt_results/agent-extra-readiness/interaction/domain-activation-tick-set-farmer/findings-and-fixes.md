# Findings and fixes - domain activation vs. tick-system set

**Verdict: READY-WITH-GAPS.** The system set is assembled from catalog options
and asserted every tick; domain activation is state-derived and observable.
Evidence: source-verified unless noted; runtime-probed: none.

## High

### F1 - `bees` and `farm` can never fail the capability gate

- Evidence: `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`
  iterates `domainCapabilityMap`, which has no `bees` or `farm` row
  (active-domains.ts:49-107, 155-163). Live callers: facade.ts:220, 280, 334,
  384.
- Impact: a misconfigured hive-work domain is reported active with no
  validation; the gate silently skips two of the eight domains.
- Fix: add rows for both domains, or iterate `activeDomains(state)` and require
  a row per domain; add a unit case asserting `bees` is covered.

## Medium

### F2 - Expected tick set is derived from the same options it checks

- Evidence: `src/farmbench/engine/facade.ts#endPhase` builds `defaultOptions`
  then `standardSystemNames(defaultOptions)` (facade.ts:304-328), and
  `src/farmbench/engine/tick.ts#assertSameSystemSet` compares against it.
- Impact: a catalog missing `apiary` would produce a bee-active farm with no
  apiary system and no assertion failure.
- Fix: assert domain-to-system coverage at startup, or make `standardSystemNames`
  unconditional for shipped systems and treat option-gated slots as explicit
  exceptions.

### F3 - No persisted record of domain activation

- Evidence: `activeDomains` is pure over state (active-domains.ts:11-35); no
  notice or seam records the transition.
- Impact: activation history is only reconstructable by diffing snapshots.
- Fix: emit a once-keyed `DOMAIN_ACTIVATED` notice from the purchase handlers
  (or compare domain sets in the tick and emit one), rather than storing a
  second domain set.

### F4: Capability check cadence

- Evidence: `assertDomainCapabilities` runs only when `validate` is true
  (Night close or `validateAlways`), facade.ts:329-335.
- Impact: a mid-day pivot can be advertised active before validation.
- Fix: run it on every phase boundary or on each state-committing tool call.

## Low

### F5 - Domain rows do not say which purchase activates them

- Evidence: observation `domains` is a string list (observe.ts:4366).
- Fix: document the enabling tools in the observation schema description, or
  add `domainEnablingTools` to the capability rows.

## Verified working (not findings)

- `activeDomains` has no config-flag path (active-domains.ts:11-35).
- `createStandardSystems` never reads active domains (systems.ts:152-220).
- `runTick` rejects missing/extra/out-of-order systems (tick.ts:90-162).
- `canonicalHash`/RNG streams keep pivot runs deterministic
  (`src/farmbench/core/canonical.ts#canonicalHash`,
  `src/farmbench/core/rng.ts#uniform`).
