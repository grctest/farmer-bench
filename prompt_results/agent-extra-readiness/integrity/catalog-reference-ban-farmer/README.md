# Catalog reference ban farmer — audit index

**Lens:** stored state holds copied ids, never live catalog objects.
**Persona:** an AI agent running a fixed-seed (`--seed 1`) season through the public tool surface, then simulating a catalog edit between sessions to confirm stored runs are unaffected because they hold copied ids. No hand-editing of state or injection of objects into the store.
**Evidence policy:** all claims **source-verified** from current `src/` and cited docs. No runtime probe executed (`bun` unavailable); no `--seed 1` dispatcher run or `bun test` invocation is claimed.

## Documents (one per stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — no tool distinguishes ids from definitions |
| 2. Catalog load | [02-catalog-load.md](02-catalog-load.md) | Works — stable bundle hash |
| 3. State population | [03-state-population.md](03-state-population.md) | Works — copied ids, detach at tick |
| 4. Guard invocation | [04-guard-invocation.md](04-guard-invocation.md) | Works — live on create/restore/tick/dispatch |
| 5. Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | Works for edits via reload; identity-only guard caveat |
| 6. Serialization | [06-serialization.md](06-serialization.md) | Works |
| 7. Long-season check | [07-long-season-check.md](07-long-season-check.md) | Works in source; no runtime probe |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Works; observability gap |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/state-seams.md#Catalog references`, `lat.md/catalog-domains.md#Registers and realism data`, `lat.md/state-model.md`, `lat.md/catalog-loaders.md`, plus root `README.md` and the remaining non-test design docs. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read.

## Headline conclusion

The suspected "catalog edit silently mutates a stored run through a held reference" seam is **not** source-verified. `assertNoCatalogReferences` is live on every facade state transition and at session creation, `detachCatalogReferences` clones shared objects at the tick boundary, `restoreRun` deep-clones and binds the catalog hash, and `hashCatalogBundle` gives the bundle a stable identity. The residual gaps are that the guard is **identity-based** against the currently loaded bundle (so a second bundle instance would not be detected) and that the persona has no tool to observe stored ids vs catalog definitions.
