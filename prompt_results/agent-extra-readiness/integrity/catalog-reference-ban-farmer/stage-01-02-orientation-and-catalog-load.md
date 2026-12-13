# Stages 1-2 - Orientation and catalog load

Lens: can an agent see stored catalog ids distinctly from catalog definitions, and does a
catalog bundle have a stable identity independent of state?

## Stage 1 - Orientation

**What the docs require.** `lat.md/state-seams.md#Catalog references` says state is forbidden
from embedding catalog objects; `lat.md/catalog-domains.md#Registers and realism data`
describes the registers as the data contract.

**What the agent can see.** `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`,
`observe.ts:3336-3343`) exposes ids and small derived views, not catalog objects. Examples:

- Enabling-tool references are validated strings (`observe.ts:3897-3905`,
  `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`).
- The beneficials catalogue view is a projection of `BENEFICIAL_PROFILES` with copied scalars
  and a copied `targetPestIds` array (`observe.ts:320-327`); it is a definition listing with an
  `enablingTool`, not state.
- Herd/apairy quality views key rows by stored ids (`observe.ts:306-319`).

**Verdict.** Works. No observation field hands the agent a live catalog object, and ids are
displayed as ids. No finding.

## Stage 2 - Catalog load

**What the code does.**

- `src/farmbench/catalog/loader.ts#loadCatalogBundle` loads every domain, assembles the bundle
  through `buildCatalogBundle`, and attaches `provenance` and `hash`
  (`loader.ts:400-419`).
- `src/farmbench/catalog/loader.ts#hashCatalogBundle` canonicalizes every bundle domain plus
  `hashCatalogProvenance()` through `canonicalHash` (`loader.ts:421-457`), so the identity is
  content-derived and independent of state.
- Cache hits are re-verified: a cached bundle is reused only when
  `hashCatalogBundle(catalogCache.bundle) === catalogCache.bundle.hash` (`loader.ts:209-218`).
- The assembled bundle is deep-frozen (`loader.ts:324`, `#freezeCatalogBundle` at
  `loader.ts:182-197`).
- `hashCatalogProvenance` folds the source register, provisional register and required source
  constant ids into the same hash (`loader.ts:331-337`).

**Live caller chain.** `loadCatalogBundle` is called by the CLI commands, the facade
(`createRun`/`restoreRun` defaults), replay and the season runner; `hashCatalogBundle` is called
by `loadCatalogBundle` (`loader.ts:215`, `416`) and by
`src/farmbench/runner/difficulty.ts:187` when re-hashing a modified event table.

**Verdict.** Works: stable, content-based bundle identity, re-verified on cache hits, immutable
after load. No finding.

**Latent note (not a finding).** The bundle is frozen, but `hashCatalogBundle` is recomputed on
every cache hit, which is O(catalog) per call; measured cost is out of scope here.
