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

## Enhancement pass

Re-verified against current source (no runtime):

- Re-derived directly: `canonicalHash`'s versioned domain prefix (`core/canonical.ts:56-64`); `stateHash` delegation (`engine/facade.ts:447-449`); bare-digest snapshot writes (`persistence/snapshot-storage.ts:72-73`), opening writes (`persistence/run-store.ts:905-906`) and backfills (`:963,990`); bare-digest tamper checks (`snapshot-storage.ts:335-341`); manifest hashing/verification (`persistence/run-manifest.ts:62,115`); replay-resume comparison (`cli/commands/replay.ts:249-252`) and frame digests (`runner/replay-cursor.ts:16-23,92-99`; `replay.ts:82`); merge-only `buildFullReplayTimeline` (`runner/replay-cursor.ts:319-336`).
- Newly checked: target selection vs resume point (`replay.ts:216,234-240`), the ignored `invokeTool` envelope and 100000 cap (`replay.ts:241-248`), and the grid checksum's absence from the strict verdict (`replay.ts:233,252,265-266,274`).
- Could not re-verify: actual replay CLI output, a double-run byte comparison, or manifest verification against a live run directory - no dispatcher probe, provider or lat CLI was authorized. Runtime not re-probed.
- Queries used: `grep manifest\.stateHash|stateHash ===|=== .*stateHash|state_hash.*manifest|opening.*stateHash`; `grep readSnapshotStates|stateHash` over `persistence`; targeted reads of `core/canonical.ts`, `persistence/snapshot-storage.ts:1-130,315-377`, `persistence/run-store.ts:460-539,585-634,875-934,935-994,1179-1237`, `engine/facade.ts:410-449`, `cli/commands/replay.ts`, `runner/replay-cursor.ts:1-336`, `persistence/run-manifest.ts`, `season/attempt.ts:555-689`.

Evidence summary: confirmed 1 (FB10-H1 High), corrected 2 (FB10-M1 Medium scope, FB10-L1 Low scope), invalidated 0, new 3 (all Medium, source-verified). All findings remain source-verified; no runtime evidence was produced.
