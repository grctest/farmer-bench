# Stage 3 — Capability validation

`assertDomainCapabilities` must enforce the new domain's capabilities at a live mutation boundary.

## Intent (docs)

`lat.md/state-model.md#...`: "This is the guard that keeps a tool from operating on an enterprise whose state seam was never populated."

## Source-verified

- `src/farmbench/engine/active-domains.ts#domainCapabilityMap:49-107`: `enabled` is `has(domain)` → `activeDomains(state)`. `present` is an equivalent state predicate — livestock `length>0` vs `Array.isArray` (`:56-59`), apiary (`:62-65`), machinery (`:68-71`), storage (`:74-77`), manure both `initialFiledAt !== undefined` (`:80-85`), aquaculture both `ponds.length>0` (`:89-95`), `extendedSystems` both `!== undefined` (`:98-105`). **[source-verified]**
- `assertDomainCapabilities:110-118` throws only on `enabled && !present`, which cannot arise from any state that produced the domain list. **[source-verified]**
- Live callers: `facade.ts:187,247,308` on state validation and validated `endPhase`; `observe-alerts.ts` mirrors the predicate. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

The stage-2 probe with an empty-herd state returned `present:true` for livestock/apiary/machinery/storage while `enabled:false`, and `assertDomainCapabilities` returned normally. No injectable state with `enabled:true, present:false` exists through `domainCapabilityMap`.

## Verdict

**Live but cosmetic.** The gate is reachable, yet it can never reject a state derived from the same predicate (F1).
