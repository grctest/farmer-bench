# 7. NAV comparability

Goal: verify whether equal NAV can still hide stateHash drift.

## Result: yes — equal NAV hides hash drift, and this is structural

- Runtime probe: after 40 phases, default (`54cd5724…01746`) and
  `gridEnabled:false` (`c771b8e1…85ed9`) had identical NAV `22055442`.
  At 16 phases, default, `gridEnabled:false`, `cellM:5` and
  `zonesEnabled:false` had four different hashes and one common NAV
  `22052029`.
- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1408`) takes only opening
  and terminal states plus outcome/pricers and returns a NAV breakdown. It
  does not take or return `stateHash`. NAV is computed from priced state
  components, not from a state digest.
- `snapshot` (`src/farmbench/engine/facade.ts:435`) returns both
  `stateHash` and `navCents`; nothing in scoring compares the former.

## Why it matters

- A leaderboard or audit that asserts comparability from equal NAV alone will
  accept runs whose canonical state differs. Here the difference is only the
  config provenance (`gridEnabled`/`zonesEnabled`/`cellM`), so it is benign
  today — but it is precisely the "different hashes, identical NAV" seam the
  prompt flagged.
- The provenance gate in `src/farmbench/runner/results.ts#adapterConfigDigest`
  (line 726) includes `spatialCellM` (line 748) and
  `detectAdapterDrift` compares it, but it does not include the full spatial
  config (`gridEnabled`, `zonesEnabled`) nor `stateHash`. Two runs with
  different `gridEnabled` share the same adapter digest.

## Fix

- Add a comparability assertion (in the validity/parity harness, not in the
  score) that compares `snapshot.stateHash` between an implicit-default run
  and an explicit-equal run at fixed ticks. This is the guard that would have
  caught the flag drift directly.
- If spatial config is meant to be single-mode, delete the config fields
  (F1), which also removes the provenance gap.
