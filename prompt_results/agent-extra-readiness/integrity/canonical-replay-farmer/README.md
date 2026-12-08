# Canonical replay farmer

Audit lens: **canonical hashes, sealed manifests and replay frames stay bit-identical**. Entity: an AI agent that runs a fixed-seed season, captures the canonical hash and replay timeline, then re-runs and verifies the sealed manifest frame-for-frame.

## Overall verdict

**Partially functional -> Partially functional.** Canonical hashing is a single deterministic serialization and the manifest verifier does check domain validity plus hash, catalog and provenance. But there are two different "state hash" definitions in the codebase, and the replay-resume equality check compares one against the other, so it can never report equality for a persisted target. Replay frames carry stored digests but none is bound to the manifest.

Enhancement pass: 1 confirmed, 2 corrected (scope), 0 invalidated, 3 new. The new findings are in the replay-resume path: `--until-day` before the newest snapshot compares different ticks, rejected `end_phase` envelopes are ignored (a bankrupt resume spins to the 100000 cap), and the strict verdict ignores the grid checksum. Runtime not re-probed.

## Technical vs economic result

- Technical: `canonicalHash` is live and used everywhere that matters; `stateHash` delegates to it. The persisted row hash uses a different (unprefixed) digest. Replay resume equality is structurally always false.
- Economic: replay/manifest verification of a profitable year is trustworthy through `verifyRunManifest`, but the replay-resume comparison the agent would use to confirm a replay is not.

## Documents

| Document | Stage |
| --- | --- |
| [stage-1-orientation.md](./stage-1-orientation.md) | Observation surfaces canonical state hash |
| [stage-2-canonical-hash.md](./stage-2-canonical-hash.md) | Single deterministic serialization |
| [stage-3-facade-hash.md](./stage-3-facade-hash.md) | `stateHash` delegates to canonical |
| [stage-4-replay-timeline.md](./stage-4-replay-timeline.md) | `buildFullReplayTimeline` reproduces the run |
| [stage-5-manifest-sealing.md](./stage-5-manifest-sealing.md) | `verifyRunManifest` verifies the artifact |
| [stage-6-rerun-probe.md](./stage-6-rerun-probe.md) | Same seed twice: hashes/frames/manifest |
| [stage-7-domain-validity.md](./stage-7-domain-validity.md) | Hash-valid but domain-invalid state |
| [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Bit-identical replay and manifest |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings |
| [verification.md](./verification.md) | What was and was not verified |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**. Evidence classes: source-verified, committed-artifact, historical.
