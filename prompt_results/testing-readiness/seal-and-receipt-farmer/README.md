# Seal-and-receipt farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/39-seal-and-receipt-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona that embeds `seed`/`apiKey` in a public artifact, replays an elevator ticket and issues repeated movement certificates. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked.

## Evidence labels

- **source-verified** — direct read of the current source symbol/call sites.
- **runtime-probed** — provider-free probe executed this pass (none run; conclusions source-traced).
- **committed-artifact** — fix confirmed from git history.

## Method

1. Read non-test `lat.md/*.md` docs plus root `README.md`, focusing on `provenance-integrity#Manifest and result sealing` / `#Canonical hashing` / `#Archive roots`, `persistence#Archives and bundles`, `marketing-channels#Elevator and freight`, `livestock-systems#Movement, processing, and reportables`.
2. Re-read every §4 symbol, including a fresh check of the leaderboard assertion call.
3. Re-checked every prior finding against current source and git history.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed (current source) | Verdict |
|---|---|---|---|---|
| 1 | Embed `seed`/`apiKey` as a benign value | field hygiene | key stripping only; empty seed list scans nothing | partially guarded |
| 2 | Edit sealed manifest | seal recomputation | fingerprint/seals recomputed | guarded |
| 3 | Tamper a bundle | archive verification | root rebuilt and hash-compared (Bun-only) | guarded |
| 4 | Replay elevator ticket with changed amount | receipt id | state-derived id → `ALREADY_SETTLED` | guarded |
| 5 | Repeated movement certificates | movement cap | 256-record cap + `herd.head`/standstill gates | guarded |

## Summary

Seal recomputation, archive verification, receipt-id replay and movement caps all still hold. The one substantive finding remains **open**: `assertPublicArtifactDisclosesNoSeed` only scans a caller-supplied seed list (default empty) and `stripPrivateArtifactFields` strips exact key names, so a seed embedded under a benign key is not detected (Medium). The Bun-only audit boundary and the prompt-wording note remain as Design items. **None was fixed since the prior pass** — the recent `results.ts` commit (`b22a8a34`) changed `createRunResultRecord` ranking exclusion only, not the artifact-hygiene code.

## Files

- `README.md` — this document.
- `field-hygiene.md`, `seal-recomputation.md`, `archive-verification.md`, `receipt-id.md`, `movement-cap.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.
