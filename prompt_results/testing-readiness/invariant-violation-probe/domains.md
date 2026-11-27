# Domains (`assertDomainCapabilities`)

**Verdict: PARTIAL.** The guard rejects a contrived `enabled && !present` state, but it is not wired into any caller and its inputs are derived from the same state, so it is effectively dead on well-formed states.

## Intent

`lat.md/state-model.md#Active domains` says optional enterprises activate from state presence, `domainCapabilityMap` reports capabilities, and `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` fails if a dependent system runs without its domain. `lat.md/invariants.md#Invariant hub` implies the hub would catch such a mismatch.

## Reality

`src/farmbench/engine/active-domains.ts:6-32` `activeDomains` derives `livestock` from `state.livestock.length > 0`, `apiary` from `state.apiary.length > 0`, `machinery`, `storage` from arrays, and `manure` from an MMP filing. `:46-94` `domainCapabilityMap` sets `enabled = has(domain)` and `present = Array.isArray(state.<seam>)`. `:97-105` `assertDomainCapabilities` throws `enabled domain <d> is not configured: <note>` when `enabled && !present`.

Two structural limits:

1. **No call sites.** Repo-wide search finds `assertDomainCapabilities` only at its definition (`active-domains.ts:97`); it is not in `invariants.ts:88-146` and no tool or dispatcher path calls it.
2. **Tautology on well-formed state.** `enabled` is computed from the same array whose `present` flag tests `Array.isArray`. For any typed `FarmState`, a present array with length > 0 is both `enabled` and `present`; an absent/empty array is neither. The only firing case is a type-violating state such as `state.livestock = 'x'` (truthy `length`, not an array).

## Probe evidence

`probe-livestock-env.ts` (domain section), seed 1:

```
domain map (base): [{"d":"livestock","enabled":true,"present":true},{"d":"apiary","enabled":false,"present":true},{"d":"machinery","enabled":true,"present":true},{"d":"storage","enabled":true,"present":true},{"d":"manure","enabled":false,"present":false},{"d":"extendedSystems","enabled":true,"present":true}]
assertDomainCapabilities(base): NO GUARD FIRED
assertDomainCapabilities(livestock=string): FIRED enabled domain livestock is not configured: herd state present
```

Note `apiary: enabled=false, present=true` in the base state — an empty-but-present array; the map treats it as "legacy, not enabled", which is correct per `lat.md/state-model.md#Core and extensions`.

Cross-relevance: no v2 scenario records this specific dead guard. `agent-readiness-v2/README.md#Still open across many personas` lists inactive/dead seams (e.g. `record_farm_plan` re-file lock, `autoResumeDecision` no caller) as a recurring pattern; this is another instance of the same class, but one that is *supposed* to be an invariant rather than a convenience helper.

## Classification

| Probe | Class |
|---|---|
| contrived `enabled && !present` with type-violating seam | guarded (guard fires, generic `Error`) |
| well-formed state | partial — guard is inert |
| reachability from hub / tools | unguarded (no callers) |
