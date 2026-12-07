# Stage 3 - Chain validity

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buildRunArchive`, `verifyRunArchive`, `verifyRunArchiveManifest`, `sealManifestContentHashes` are exported. |
| Reachable | Yes | CLI export/verify and season sealing call them. |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes | `verifyRunArchive` rebuilds the tree and compares canonical hashes (`archive.ts:250-257`). |
| Observable/recoverable | Yes | Boolean verification plus thrown errors on limit/traversal failures. |
| Settled/durable | Yes | Archive manifest is written atomically (`archive.ts:218-222`). |
| Repeatable/economical | Yes | Root is order-independent (entries sorted by path). |

## Trace

- Tool/schema: CLI `export-run`/`verify-run`; season manifest sealing.
- Registration/availability: exported through `public/persistence.ts`.
- Handler: `verifyRunArchive(runDirectory, archive, limits)`.
- Engine mutation: none; read/verify only.
- Scheduler/Night caller: run finish / season sealing.
- Persisted state/invariants: `rootHash = canonicalHash({runId, entries:[{path,size,hash}]})` (`archive.ts:149-157`); WAL is folded in before hashing (`archive.ts:143`).
- Observation/alert: mismatched bytes, size or run id fail verification.
- Ledger/NAV: archive is evidence for a published score, not a score input.
- Source symbol: `src/farmbench/persistence/archive.ts#verifyRunArchive`, `src/farmbench/season/manifests.ts#sealManifestContentHashes`.
- Evidence class: source-verified.

## Result

Pass. A deduplicated commit does not invalidate the chain: the archive is rebuilt from the on-disk tree, and the manifest seal is a canonical hash over attempts sorted by `runId` (`manifests.ts:108-121`). Re-verification after dedupe therefore remains valid because dedupe changes no archive file content.
