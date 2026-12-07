# Verification - canonical replay

## What was verified

- `canonicalHash` is the single deterministic serializer (`core/canonical.ts:56-64`), used by `facade.ts#stateHash` (`447-449`) and `run-manifest.ts` (`62,115`).
- `verifyRunManifest` checks `assertStateInvariants` before the hash, plus runId, catalog hash and provenance (`run-manifest.ts:84,104-117`).
- `parseSnapshotRow` also validates invariants (`snapshot-storage.ts:343-348`).
- Persisted `state_hash` is a bare `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:72-73`, `run-store.ts:905-906`), while `stateHash` is domain-prefixed `canonicalHash`.
- `replay.ts:249-252` compares the prefixed value to the unprefixed stored value.
- `buildFullReplayTimeline` is a read-only merge with no frame digests (`replay-cursor.ts:319-336`).

## What was not verified

- No `--seed` 365-day run, no double-run byte comparison, and no dispatcher probe were executed. Runtime is **not re-probed**. No model provider was invoked.
- The exact runtime output strings of the replay CLI were not captured.

## rg queries used

- `stateHash|canonicalHash|buildFullReplayTimeline|verifyRunManifest` over `src/farmbench` (100+ matches, narrowed per file).
- `hashCatalogBundle` over `src/farmbench`.
- Targeted reads of `core/canonical.ts`, `engine/facade.ts:430-449`, `runner/replay-cursor.ts:300-389`, `persistence/run-manifest.ts`, `cli/commands/replay.ts:225-274`, `persistence/run-store.ts:585-617,895-915`, `persistence/snapshot-storage.ts:318-377`.

## Evidence summary

Source-verified: 3 findings (1 High, 1 Medium, 1 Low). Two suspected seams were checked and found clean (manifest domain validity, facade delegation).

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime result: not re-probed.
