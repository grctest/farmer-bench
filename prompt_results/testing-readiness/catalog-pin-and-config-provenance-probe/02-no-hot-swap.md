# Path 2: no hot swap

Objective 2 - replacing the catalog mid-season cannot silently reprice the live
run.

## Intended behaviour

`lat.md/architecture.md#Architecture#Rulesets and comparability`: one ruleset,
one frozen system set, and a run's configuration is stamped on every opening.
`lat.md/design-decisions.md` (Hash order / Determinism first): identity is a
cache key, never an authority; a changed input must change a hash.

## Two cases

### Same process (catalog file swapped while the run lives)

**Pass.** The `LoadedCatalogBundle` is an in-memory, deep-frozen object
(`freezeCatalogBundle`, `loader.ts:186-198`) held by the `FarmRun`. Systems are
assembled from that object (`createSession`, `dispatcher.ts:389-490`), and the
system-set cache key includes `run.catalog.hash`
(`facade.ts:319-329`). A file swap cannot mutate the held bundle. The loader's
fingerprint only matters if something loads again - within one process the run
does not.

### Reopen after a restart (the real seam)

**Fail.** Every reopen path loads the catalog from disk and passes it into a
session while only echoing the recorded hash:

- `src/farmbench/cli/commands/replay.ts#runReplayResume` (189-287):
  `const catalog = await loadCatalogBundle();` (221) then
  `createSession({ seed, catalogHash: run.meta.catalogHash, catalog, state })`
  (222-232). No comparison of `catalog.hash` with `run.meta.catalogHash`.
  The resumed session then ticks (`end_phase`, 241-248).
- `src/farmbench/cli/commands/replay.ts#runReplay` (321-385): same pattern at
  345-356.
- `src/_elysia/app/src/sessions/manager.ts#SessionManager.restore`
  (1504-1552): opens the store writable, reads the run, and attaches
  `catalog: this.context.catalog` with `catalogHash: run.meta.catalogHash`
  (1542-1552). The live session then commits new snapshots under the old pin.
- `src/farmbench/season/orchestration.ts#orchestrateSeason` loads the catalog
  once (238) and `--resume` never compares it with the catalog hash in prior
  `run_meta` rows or result provenance.

`createSession` (`dispatcher.ts:389-490`) never validates the hash pair; it
uses the catalog for `catalogSystemOptions`, so the new constants take effect
while `FarmRun.catalogHash` still claims the old catalog.

## Consequence

A restart after a catalog change resumes a run under different physics with a
provenance field that still names the old catalog. The snapshot chain stays
self-consistent (each state hashes correctly), so nothing rejects the run; only
a later `verify-run` against the changed on-disk catalog would notice, and it
would report it as an archive failure rather than a repin.

## Verdict

**MED-1.** The in-memory pin is sound; the reopen pin is not enforced.

Runtime not re-probed.
