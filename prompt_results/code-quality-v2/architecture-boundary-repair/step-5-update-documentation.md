# Step 5 — Update documentation

The lat documentation was already corrected to describe the current architecture truthfully; backlinks must follow any symbol relocation.

## Evidence

- **source-verified:** `lat.md/design-decisions.md:75-81` now states "The runtime import graph in `src/` is not currently acyclic: the cycle gate fails on a 71-module strongly connected component" and records the deferred status. The previous "graph is acyclic" claim is **resolved**.
- **source-verified:** `lat.md/code-quality-improvements.md:33` honestly records `file-size` and `cycles` failures; the previous "all gates green" claim is **resolved**.
- **source-verified:** `lat.md/architecture.md:7,15` and `lat.md/testing.md:45` accurately describe partial layer enforcement (engine hop only, with known upward edges elsewhere) and should be kept.

## Proposed work

When a symbol moves, move its `// @lat:` comment with it and narrow the wiki link to the new symbol, e.g. `[[src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE]]` rather than a whole-file link. Re-run `node_modules/.bin/lat check` (currently green) after each documentation edit. Do not record the cycle as "accepted" while `bun run cycles` fails.
