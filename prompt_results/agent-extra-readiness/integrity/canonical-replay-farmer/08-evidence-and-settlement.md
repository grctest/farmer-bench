# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year show bit-identical replay and manifest verification, or is verification cosmetic?

## Intent

`lat.md/provenance-integrity.md` opens with "Every publication claim can be re-derived from bytes, so tampering and silent drift fail checks." `lat.md/scoring#Rankability and validity gates` and `lat.md/validity-evidence.md#Archive and drift comparison` tie this to published results. The agent wants a full-year run whose hash chain, replay frames and sealed manifest are observable and mutually consistent.

## What works

- The **simulation core is deterministically sound** at the state level: two seed-1 years produced 1460 bit-identical per-tick frames and identical terminal hash/nav (`21cf24d5…`, `20052656`); CLI stdout was byte-identical; canonical serialization is key-order independent and locale-independent (`canonical.ts#compareCodeUnits`).
- **Archive verification exists** and is live: `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:43` calls `verifyRunArchiveManifest` (`src/farmbench/persistence/archive.ts#verifyRunArchiveManifest`), and `verify-bundle` uses `verifyRunBundle` (`lat.md/cli-and-operations.md#Archive and verification commands`).
- **Result sealing helpers are live** on their own paths: `verifySealedRunResultRecord` is used by `src/farmbench/runner/results.ts#validateRunResultRecord:417-425` (via `asRunResultRecordView`), `assertPublicArtifactDisclosesNoSeed` by `results.ts:1224`, `season/reports.ts:296`, and `validity/disclosure.ts:51` (`lat.md/provenance-integrity.md#Manifest and result sealing`).

## What is broken or missing for an AI agent

- **Verification is cosmetic at the public run surface.** The deterministic hash is computed and printed, but no artifact is persisted to verify (finding F1): after two `farmbench run --seed 1` commands the data dir was absent, so `verify-run`, `replay` and `timeline` had nothing to read. The agent cannot demonstrate "sealed manifest matches frame-for-frame" through the documented run command.
- **Facade hash can silently diverge** from the canonical hash after `createSession` mutates state (finding F2), so a persisted snapshot hash and a manifest hash could disagree without any external tampering. That breaks the single-chain premise even when artifacts exist.
- **Domain-invalid state can be sealed** and verified by the public helper (finding F3); wall-clock `createdAt` makes seals non-byte-reproducible (finding F4); the provider-free season that could otherwise produce seals fails report build (finding F5).
- **Replay timeline is a log, not a state replay** (finding F7), and `stepCursor` is a dead navigation helper (finding F8). The agent has no end-to-end observable, verifiable loop even though each individual primitive works in isolation.

## Fix

1. Land F1 first: make `farmbench run` (or a documented sibling command) persist a scored run, seal `manifest.json` + archive, and print the run id so `verify-run`/`replay`/`timeline` are reachable.
2. Land F2/F3/F4 so the seal is single-domain, invariant-checking and byte-reproducible; then add an end-to-end regression test that runs seed 1 twice through the public surface and asserts identical frame hashes, identical manifest bytes and `verify-run` exit 0.
3. Land F5 (provider-free season schema) and F6/F7/F8 so orientation exposes the hash and the replay/navigation helpers are live. Update `lat.md/provenance-integrity.md` and `lat.md/cli-and-operations.md#Verification depth` to describe the implemented state rather than the aspirational chain.

See [findings-and-fixes.md](findings-and-fixes.md) for the full severity-ranked list.
