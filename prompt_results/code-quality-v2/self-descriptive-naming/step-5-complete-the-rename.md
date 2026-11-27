# Step 5 — Complete the rename

All proposed renames are local to a function or module and do not change exported names. If a later pass widens scope to an exported symbol, the following surfaces must move together.

## Checklists for a complete rename

1. **Call sites.** `envelope(...)` is module-private in `runner/dispatcher.ts` (declaration at :619, used throughout the file); `coopOpportunityRelevance` is exported at `engine/coop-system.ts:562` and may have callers outside the module — search all `src/`, `tests/`, `scripts/` before renaming.
2. **Exported barrels.** `src/farmbench/api-manifest.json` has `schemaVersion: 1` and a fingerprint of sorted runtime exports from `src/farmbench/index.ts`; any public export rename requires `bun run api:check` (and `api:manifest` only after a deliberate API decision) plus `lat.md/api-barrels.md` and `lat.md/public-api.md` updates. No public rename is proposed here.
3. **Test imports.** Existing suites already reference the exported helpers (e.g. `tests/unit/tools/boundary.test.ts` for envelope predicates, `tests/unit/engine/...` for co-op behavior). A completed rename must keep imports and `@lat:` spec backlinks aligned.
4. **`// @lat:` backlinks.** Keep each backlink adjacent to the same declaration; do not attach it to a renamed local. `lat check` must still pass.
5. **Wiki links.** `lat.md/` links that name a renamed symbol (e.g. `[[src/farmbench/engine/coop-system.ts#coopOpportunityRelevance]]` if present) must be updated in the same pass. The proposals here do not rename any linked symbol.

## Golden and reference invariance

No value, ordering, key name or draw address changes in any proposal, so golden hashes and the reference year should be unchanged. The canonical verification commands (`bun run check`, `bun run golden`, `bun run reference:check`) could not be run here (`bun` missing); see [verification.md](verification.md). Any future implementation must run them before claiming invariance.
