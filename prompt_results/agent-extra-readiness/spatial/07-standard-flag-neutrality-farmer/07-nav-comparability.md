# Stage 7 — NAV comparability

Question: earlier audits found different state hashes with identical NAV; verify whether equal NAV
can still hide hash drift, and whether equal-NAV runs produce equal hashes under differing spatial
overrides.

## Verdict

**Equal NAV can hide hash drift — confirmed.** The suspected seam is reproduced statically: an
explicit `gridEnabled: false` (or `cellM: 5`) override changes `stateHash` with identical NAV.

## What works (source-verified)

- NAV and hash are deliberately separate authorities.
  `src/farmbench/engine/scoring.ts#computeNav` / `#scoreFarmRun` (lines 1291+, breakdown type at
  1135–1155) price only state seams that carry value; `SCORING_POLICY_HASH` (line 1122) pins the
  policy. `scoreFarmRun` has **no read of `runConfig.spatial`** (grep: no matches), so a config
  stamp cannot alter profit or NAV.
- `src/farmbench/engine/facade.ts#navSnapshot` (lines 405–429) caches NAV by state identity and
  deliberately avoids hashing; `snapshot` (lines 431–439) calls `stateHash` separately. This is
  documented in `lat.md/design-decisions.md#Immutable state`: NAV equality does not imply hash
  equality in general.
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` prices zone/soil/quality from
  **actual** field and zone data (e.g. `zoneCropValues` at scoring.ts:1469–1472), which is
  unchanged by the inert flags — so NAV is genuinely identical across the override legs.

## What is broken / missing

- **Reproduced seam:** the live-caller chain in `findings-and-fixes.md#F1` shows the override is
  stamped into `FarmState.runConfig` (hashed) but no physics or NAV seam reads it. Therefore two
  `--seed 1` runs differing only by `spatial: { gridEnabled: false }` have identical NAV and
  different `stateHash`. Hash drift is invisible to NAV-based checks.
- Hash drift can also hide inside NAV equality for many non-priced fields (config flags, notices,
  ids), so the benchmark's NAV-only observability (`navSnapshot`, `ScriptedRunResult.navCents`)
  cannot detect it.
- **No comparability gate compares hashes across attempts.** Rankability
  (`src/farmbench/runner/rankability.ts#isRankable`) keys on outcomes and evidence, not on a
  replayed hash chain. `src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection` (the only
  leaderboard ruleset guard) has no live caller outside tests — it is advisory-only. The
  single-mode determinism test asserts a seed replay chain but not cross-override neutrality.
- `src/farmbench/season/attempt.ts:421–423` publishes `spatialCellM` from `runConfig.spatial.cellM`
  rather than the physical `field.gridRef.cellM`, so a hash-drifting, physics-inert override is
  *reported as if it were a real resolution change* — the opposite of an honest audit trail.

## Fix

- Remove inert flags from hashed state or make them live (Stage 5), so a differing hash always
  corresponds to a differing physical truth.
- Wire `mixedRulesetRejection` into `buildLeaderboard`, and add a validity-evidence check that
  two attempts sharing seed/catalog/config produce the same `stateHash` chain; explicitly include
  an implicit-vs-explicit-default spatial leg.
- Derive provenance `spatialCellM` from `field.gridRef.cellM` in `season/attempt.ts` and
  `runner/results.ts`, so the published resolution cannot diverge from the run's physics.

## Evidence

**source-verified** — `scoring.ts#scoreFarmRun`/`#computeNav`/`#environmentalQualityBreakdown`,
`facade.ts#navSnapshot`/`#snapshot`/`#stateHash`, `rankability.ts#isRankable`,
`authorized-probe.ts#mixedRulesetRejection`, `season/attempt.ts:421–423`. No runtime probe was run
(the delta is derived from the stamped config and NAV's lack of config reads).
