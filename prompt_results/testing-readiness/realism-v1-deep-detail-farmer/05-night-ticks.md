# 05 — Night ticks and the divergence guard

**Docs:** `lat.md/spatial-internals.md#Kernels and shards`, `lat.md/architecture.md#Canonical order`. **Source:** `engine/tick.ts:19,55,80` (`runTick`, `CANONICAL_SYSTEM_ORDER`), `engine/systems.ts`, `engine/spatial/grid-tick.ts`, `engine/livestock-detail-tick.ts#advanceHerdDetail`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Grid-tick and detail-tick run in canonical order | `CANONICAL_SYSTEM_ORDER` drives `runTick` | guarded |
| System-set divergence | `runTick` throws on divergence rather than silently changing physics | guarded |
| Standard path unaffected | standard config has `gridEnabled:false`, `detail:'herd'` | guarded |

## Verdict

**REACHABLE.** `runTick` at `tick.ts:80` enforces the canonical order; no silent physics change found. The divergence guard is a throw, matching the prompt's expectation.
