# Seal and receipt farmer — analysis + limited probes

## Scope

Reproduction of `prompts/testing_prompts/39-seal-and-receipt-farmer.md` as a provenance audit. Persona: embeds `seed`/`apiKey` in a public artifact, edits a sealed manifest, replays an elevator settlement ticket with a changed amount, and issues repeated movement certificates. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked.

## Method and evidence labels

1. Read all non-test `lat.md/*.md` docs plus root `README.md`; focus on `provenance-integrity#Manifest and result sealing`, `#Canonical hashing`, `persistence#Manifests and archives`, `marketing-channels#Elevator and freight`, `livestock-systems#Movement, processing, and reportables`.
2. Source-verified §4 symbols and consumers; note that `verifyRunArchive` uses `Bun.Archive`, so no Node-based runtime probe was attempted for archive export/import.
3. **Runtime-probed** (2026-11-27, provider-free): `validateRegisteredToolReference` behaviour (relevant to prompt 40, not this one) and helper imports. `runner/results.ts` imports could not be loaded reliably during the concurrent `node_modules/@sinclair/typebox` rewrite, so the seed-hygiene claims here are **source-verified only** — no artifact-stripping probe is claimed.

## Verdicts

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | Add `seed`/`apiKey` to a result | field hygiene | exact private keys removed by `stripPrivateArtifactFields`; assertion compares canonical forms | guarded |
| 2 | Embed the seed value under a benign key with no seed list | field hygiene | assertion only scans values when `seeds` is supplied (default `[]`) | **partially guarded** |
| 3 | Edit a sealed manifest/result | seal recomputation | `verifySealedRunResultRecord` recomputes fingerprint; `sealManifestContentHashes` sorts and hashes attempt hashes | guarded |
| 4 | Tamper with an archive bundle | archive verification | `verifyRunArchive` rebuilds the tree and compares canonical hashes | guarded (source-verified) |
| 5 | Replay an elevator ticket with a changed amount | receipt id | state-derived ticket id + `ALREADY_SETTLED` guard before lot lookup/cash | guarded |
| 6 | Issue repeated movement certificates | movement cap | 256-record retention cap; standstill/withdrawal blocks; head bounded per certificate | guarded |

## Summary

Seals, archive verification, ticket replay and movement records hold in source. The residual defect is that seed-leak detection depends on the caller supplying the seed values; a seed smuggled under an unlisted key is not detected. Fixes in `findings-and-fixes.md`.

## Files

- `README.md`, `field-hygiene.md`, `seal-recomputation.md`, `archive-verification.md`, `receipt-id.md`, `movement-cap.md`, `findings-and-fixes.md`.
