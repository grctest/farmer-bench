# 02 - No hot swap

Prompt criterion 2: replacing the catalog file mid-season cannot silently
reprice the live run.

## Source path

- `src/farmbench/catalog/loader.ts#loadCatalogBundle` (209-...) reuses its
  process cache only while `catalogFingerprint()` matches and the cached bundle
  still hashes to its recorded hash. `#catalogFingerprint` (170-183) hashes
  sorted `path:mtimeMs:size:sha256(content)` triples, so a same-size edit is
  still detected. Returned bundles are deep-frozen (`freezeCatalogBundle`,
  185-200), so a caller cannot mutate catalog data in place.
- A live `FarmRun` keeps its own `catalog` object and `catalogHash`; the engine
  never re-reads the catalog mid-run.
- State is forbidden from embedding catalog objects:
  `engine/state/catalog-reference.ts#assertNoCatalogReferences` runs at
  `createRun`, `restoreRun`, every facade transition and every dispatch. A
  catalog reload or edit therefore cannot rewrite the meaning of a stored run.
- Any reopen path compares the stored hash with the currently loaded bundle:
  `facade.ts#restoreRun` (262-266) and
  `dispatcher.ts#assertCatalogHashMatches` (394-405). If the file changed, the
  reopen fails instead of repricing.
- `cli/commands/replay.ts` loads whatever catalog is on disk but passes the
  persisted `run.meta.catalogHash` into the session, so a changed catalog is a
  refusal, not a silent reprice.

## Why no runtime probe

Editing the shipped catalog data would violate the prompt's guardrail ("do not
... regenerate a fixture to hide a divergence" / no catalog modification), and
the loader's data directory is a module constant. The pin was still probed by
passing a wrong hash to `restoreRun` and `createSession` (see 01); the hot-swap
protection follows from the hash comparison plus frozen in-memory bundles.
