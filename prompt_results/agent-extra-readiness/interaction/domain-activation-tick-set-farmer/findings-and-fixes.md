# Findings and fixes — domain activation tick set

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — Medium: `assertDomainCapabilities` is a live but tautological gate

**File/symbol:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap:49-107` computes `enabled` via `has(domain)` → `activeDomains(state)` (`:52-53`) and `present` via an equivalent predicate for every row — livestock `length>0` vs `Array.isArray` (`:56-59`), apiary (`:62-65`), machinery (`:68-71`), storage (`:74-77`), manure both `initialFiledAt !== undefined` (`:80-85`), aquaculture both `ponds.length>0` (`:89-95`), `extendedSystems` both `!== undefined` (`:98-105`). `assertDomainCapabilities:110-118` throws only when `enabled && !present`, a condition that cannot arise from any state that produced the domain list.

**Live-caller chain:** `engine/facade.ts:187, 247, 308` call it on state validation and each validated `endPhase`; `observe-alerts.ts:1296-1304` mirrors the same predicate for alerts. So the gate is reachable but cosmetic.

**Impact:** `lat.md/state-model.md#Active domains` promises the guard "keeps a tool from operating on an enterprise whose state seam was never populated". In reality a domain whose predicate is true always has its backing seam by construction, so the guard adds no enforcement and the high-severity alert can never fire.

**Fix:** derive `enabled` from an independent source (e.g. a persisted activation marker or the system options that registered the tick system) and keep `present` as the state predicate; then `enabled && !present` becomes a genuine mismatch. Add a test that injects a state with an activation marker but no herd/colonies/machines and expects `assertDomainCapabilities` to throw.

## F2 — Medium: the agent cannot observe the tick-system set

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:2441` publishes `domains: activeDomains(state)` but no `systems`/`systemNames` field (grep over `observe.ts` finds none). The authoritative list lives in `runner/dispatcher.ts#createSession:423-424` (`session.systems`, `session.expectedSystems`) and is asserted in `engine/tick.ts#assertSameSystemSet:113-127`.

**Impact:** the agent can watch domains grow but has no tool-visible before/after comparison for the tick-system set — the central claim of this lens is unverifiable through the public surface.

**Fix:** add `systemNames: session.expectedSystems` (when a session is available) or `systemNames: standardSystemNames(options)` to `buildObservation` options and publish it as `systems` in `Observation`; alternatively expose a read-only `get_simulation_status` tool that reports the exact expected set.

## F3 — Low: `expectedSystems` is frozen at session creation

**File/symbol:** `runner/dispatcher.ts#createSession:395-424` builds `systems` and `expectedSystems` from one `systemOptions` object; `facade.ts#endPhase:275-302` caches systems by catalog hash / competitor flag / ruleset. A change to catalog or ruleset inside a session would leave `expectedSystems` stale while the assertion still passes against the stale list.

**Impact:** no public tool mutates the catalog today, so this is latent rather than active; it matters for future runtime catalog swaps or mid-run ruleset changes.

**Fix:** recompute `standardSystemNames` from the current catalog/ruleset at each `endPhase` and compare it to `session.expectedSystems` before `runTick`, throwing `SYSTEM_SET_DRIFT` on change.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `assertDomainCapabilities` enabled/present predicates are identical; gate cannot fail |
| F2 | Medium | Observation shows `domains` but not the tick-system set |
| F3 | Low | `expectedSystems` captured at session creation, not recomputed |
