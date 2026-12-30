# Archive verification

## Scope

`verifyRunArchive` must detect a tampered run bundle or archive manifest.

## Docs and source

- `lat.md/persistence.md#Manifests and archives` — archives bind the full
  artifact tree; verification rebuilds the tree and compares the canonical
  archive hash.
- `lat.md/provenance-integrity.md#Canonical hashing` — archive root hash chain.
- `src/farmbench/persistence/archive.ts#verifyRunArchive` (`:253`),
  `#buildRunArchive` (`:140`), `#writeRunArchiveManifest` (`:215`),
  `#verifyRunArchiveManifest` (`:229`)

## Runtime probe (seed 1)

A temp run directory held `run.json` and `events.log`; `writeRunArchiveManifest`
wrote `archive.json` with a 2-entry tree and a 64-character `rootHash`.

| Step | `verifyRunArchive` | `verifyRunArchiveManifest` |
|---|---|---|
| clean directory | `true` | `true` |
| `events.log` replaced with `TAMPERED` | `false` | `false` |
| original `events.log` restored | `true` | — |
| supplied archive entry has altered `size` | `false` | — |

The supplied manifest is recomputed, not trusted: changing any entry's size
(while leaving the root hash) breaks the canonical comparison.

## Observed state / score effects

None. Verification reads the directory and returns a boolean; it never mutates
files, state, cash or score.

## Verdict

**Pass.** A tampered run directory and a tampered archive manifest are both
detected.

Evidence class: `runtime-probed`.
