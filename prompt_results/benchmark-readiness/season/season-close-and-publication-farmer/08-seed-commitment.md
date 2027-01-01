# 8. Seed commitment

## Contract
`commitSeasonSeedSet` and `commitEffectiveSeedSet` bind the declared and effective seed sets (with replicate seeds for V1) (`lat.md/season-workflows.md#Planning`, `lat.md/validity-evidence.md#Capabilities and disclosure`).

## Evidence
- Code: `src/farmbench/season/manager.ts#commitSeasonSeedSet` hashes `{seasonId, seeds}` (excluding `committedAtIso`).
- Code: `#commitEffectiveSeedSet` hashes the sorted per-attempt `{modelKey, seedIndex, runNumber, seed}` entries under a `farmbench-effective-seed-set-v1` domain tag.
- Probe: `commitEffective: 446844529c62`.
- Live caller: `runSeasonCli` calls `commitEffectiveSeedSet` (`src/farmbench/season/cli.ts:223`) and `commitSeasonSeedSet`.

## What works
- Both commitments are deterministic and the effective set pins replicate seeds.
- Season CLI envelope carries seed-commitment side-band metadata (`seasonSeedCommitmentRecord`, `commitmentCrosswalk`).

## Gaps
- `commitSeasonSeedSet` accepts `committedAtIso` outside the fingerprint by design; documented.
- No documented caller re-verifies the commitment before publishing beyond the validity gate path.

## Fix
- None required.

