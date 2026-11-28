# Findings and fixes — domain activation tick set

Re-audited against current `src/` on 2026-11-28. Every finding cites a current file/symbol pair with a live-caller chain or a recorded seed-1 probe. **[source-verified]** unless otherwise labeled.

## F1 — Medium: `assertDomainCapabilities` is a live but tautological gate

`src/farmbench/engine/active-domains.ts#domainCapabilityMap:49-107` computes `enabled` via `has(domain)` → `activeDomains(state)` (`:52-53`) and `present` via an equivalent predicate for every row — livestock `length>0` vs `Array.isArray` (`:56-59`), apiary (`:62-65`), machinery (`:68-71`), storage (`:74-77`), manure both `initialFiledAt !== undefined` (`:80-85`), aquaculture both `ponds.length>0` (`:89-95`), `extendedSystems` both `!== undefined` (`:98-105`). `assertDomainCapabilities:110-118` throws only on `enabled && !present`, a condition that cannot arise from any state that produced the domain list. **[source-verified] [runtime-probed]**

**Live-caller chain:** `engine/facade.ts:187,247,308` call it on state validation and each validated `endPhase`; `observe-alerts.ts` mirrors the same predicate; `buildObservation:2541` now publishes the capability rows.

**Impact:** `lat.md/state-model.md#Active domains` promises the guard "keeps a tool from operating on an enterprise whose state seam was never populated", but a domain whose predicate is true always has its backing seam by construction. The guard adds no enforcement and the capability row cannot report a misconfiguration.

**Fix:** derive `enabled` from an independent source (a persisted activation marker or the system options that registered the tick system) and keep `present` as the state predicate; then `enabled && !present` becomes a genuine mismatch. Add a test that injects `enabled:true` with no herd/colonies/machines and expects a throw.

## F2 — Medium: the agent still cannot observe the tick-system set (capabilities now visible)

`src/farmbench/engine/observe.ts#buildObservation:2540-2541` publishes `domains` and `capabilities` but no `systems`/`systemNames` field (grep over `observe.ts` finds none). The authoritative list lives in `runner/dispatcher.ts#createSession:426-427` (`session.systems`, `session.expectedSystems`) and is asserted in `engine/tick.ts#assertSameSystemSet:113-127`. **[source-verified]**

**Now partially fixed:** commit `b22a8a34` added `capabilities: domainCapabilityMap(state)` to `Observation` (`:1743`, `:2541`), so capability state is no longer invisible — the earlier claim that the agent sees nothing beyond `domains` is stale. **[committed-artifact]**

**Fix:** add `systemNames: session.expectedSystems` (when a session is available) or `systemNames: standardSystemNames(options)` to `buildObservation` options and publish it as `systems` in `Observation`; alternatively expose a read-only `get_simulation_status` tool reporting the exact expected set.

## F3 — Low: `expectedSystems` is frozen at session creation

`runner/dispatcher.ts#createSession:398-427` builds `systems` and `expectedSystems` from one `systemOptions` object; `facade.ts#endPhase:275-302` caches systems by catalog hash / competitor flag / ruleset. A catalog or ruleset change inside a session leaves `expectedSystems` stale while `assertSameSystemSet` still passes against the stale list. **[source-verified]**

**Impact:** no public tool mutates the catalog today, so this is latent rather than active.

**Fix:** recompute `standardSystemNames` from the current catalog/ruleset at each `endPhase` and compare it to `session.expectedSystems` before `runTick`, throwing `SYSTEM_SET_DRIFT` on change.

## Now fixed (removed from open findings)

- **Capability map entirely invisible to the agent** — `buildObservation:2541` now publishes `capabilities` (`b22a8a34`).

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `assertDomainCapabilities` enabled/present predicates are equivalent; gate cannot fail |
| F2 | Medium | Observation shows domains/capabilities but not the tick-system set |
| F3 | Low | `expectedSystems` captured at session creation, not recomputed |
