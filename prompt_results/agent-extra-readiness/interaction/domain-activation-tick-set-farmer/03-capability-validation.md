# Stage 3 — Capability validation

`assertDomainCapabilities` must be a real enforcement gate at a live mutation boundary, not an advisory helper.

## Intent (docs)

`lat.md/state-model.md#Active domains` says `assertDomainCapabilities` "fails if a dependent system runs without its domain" and is "the guard that keeps a tool from operating on an enterprise whose state seam was never populated".

## Source-verified chain

- `src/farmbench/engine/active-domains.ts#assertDomainCapabilities:110-118` iterates `domainCapabilityMap(state)` and throws when `capability.enabled && !capability.present`.
- It **has live callers**: `src/farmbench/engine/facade.ts:187, 247, 308` (state/tick validation), so the suspected "no live caller" seam is not the problem.
- But the gate cannot fail. `domainCapabilityMap` (`:49-107`) computes `enabled` and `present` from the *same* predicate for every row: livestock `has('livestock')` vs `Array.isArray(state.livestock)` (`:56-59`); apiary (`:62-65`); machinery (`:68-71`); storage (`:74-77`); manure both from `initialFiledAt !== undefined` (`:80-85`); aquaculture both from `ponds.length > 0` (`:89-95`); `extendedSystems` both from `state.extendedSystems !== undefined` (`:98-105`). Since `has(domain)` itself calls `activeDomains(state)` (`:52-53`), enabled ⇒ present for all seven rows.

## Verdict

**Cosmetic.** The helper is live but tautological: it cannot detect a domain enabled without its backing state, because the same expression defines both flags. Fix in F1.
