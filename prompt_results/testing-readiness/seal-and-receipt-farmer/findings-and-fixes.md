# Findings and fixes — seal and receipt farmer (re-audit 2026-11-28)

Severity-ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing in the tree was changed. Every finding was re-verified against the current source this pass. **No prior finding has been fixed — all three remain open.**

## Medium — seed-value disclosure check is only as good as the supplied seed list (OPEN)

**Evidence (source-verified):** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed:669` takes `seeds: readonly string[] = []` and filters that list against the stripped artifact. With the default empty list, no value scan occurs. `stripPrivateArtifactFields:649` removes only exact key names from `PRIVATE_ARTIFACT_KEYS`, so a seed embedded under `note`/`label`/a custom field survives. Re-checked this pass: the leaderboard call at `:1247` invokes the assertion with **no seed argument**.

**Impact:** a seed can be published in a public artifact if it is not placed under a recognised key and the caller does not enumerate it — exactly the persona's embedding tactic.

**Fix:** require a non-empty, operator-supplied seed commitment list for every public-artifact assertion (fail closed when absent), and extend `stripPrivateArtifactFields` with value-level redaction for configured secret patterns. Add a test that writes the operator seed under `note` and asserts the publication gate throws.

## Design — archive verification is Bun-specific and not probeable from the Node audit path (OPEN)

**Evidence (source-verified):** `src/farmbench/persistence/archive.ts` uses `Bun.Archive.write`/`new Bun.Archive`; this audit runtime is Node v26. No tampered-bundle runtime probe was run.

**Impact:** provider-free audits cannot exercise export/import verification; correctness rests on source tracing and the project's Bun test suite.

**Fix:** document the Bun-only boundary in `lat.md/provenance-integrity.md#Archive roots`, and add a Bun-only probe script to the release gate that edits one entry hash and asserts `verifyRunBundle` fails.

## Design — prompt wording on `HERD_MOVEMENT_CAP` conflates record retention with head cap (OPEN)

**Evidence (source-verified):** `engine/livestock-movements.ts:25,133-146` caps stored records at 256; per-certificate head is bounded separately at `:291-306` by `herd.head`, and sale paths decrement head.

**Fix:** reword prompt §3.5 to "movement records are bounded and certificates state-gated"; no code change required.

## Verified guards (not findings)

- `stripPrivateArtifactFields` removes all listed private keys recursively (`results.ts:649`).
- `verifySealedRunResultRecord` recomputes fingerprint and checks provider/model identity (`results.ts:594`).
- `sealManifestContentHashes` sorts by runId and hashes per-attempt hashes (`manifests.ts:107`).
- `verifyRunArchive` rebuilds the tree and compares canonical hashes (`archive.ts:250`).
- `elevatorSettlementTicketId` is state-derived and `ALREADY_SETTLED` fires before cash (`logistics.ts:1325-1344`).
- Standstill/withdrawal and 256-record retention bound movement certificates (`livestock-movements.ts`).

## Now-fixed items

None. All three findings remain open against the current tree (the recent `b22a8a34` change to `results.ts` touched ranking exclusion only, not artifact hygiene).
