# Stage 2 — Ruleset parsing

Question: drive `resolveRunConfig`; is `realism_v1` the only ruleset resolved, and is it stamped
exactly as documented?

## Verdict

**Works for the ruleset literal; one accepted selection is silently ignored.**

## What works (source-verified)

- `src/farmbench/engine/run-config.ts#resolveRunConfig` (lines 202–296) sets
  `rulesetId: 'realism_v1'` unconditionally at line 233. `RunConfigSelection` (lines 20–50) has
  no ruleset or compounding switch. This matches `lat.md/architecture.md#Rulesets and
  comparability` ("`resolveRunConfig` always resolves `rulesetId: 'realism_v1'`") and
  `lat.md/livestock.md` (line 21).
- The same function resolves `spatial` through `resolveSpatialConfig(selection.spatial)` at line
  206 and stamps `livestock: { detail: 'individual' }` at line 235, plus difficulty,
  observability, profile ids, observation knobs and opt-in flags (lines 232–295). Unknown
  difficulty/observability labels fail closed (lines 211–221).
- Live caller chain for the resolver:
  `src/farmbench/engine/facade.ts#createRun` (lines 151–189) → `resolveRunConfig` →
  `applyRunConfigToState` (line 196) → `FarmState.runConfig`. A second live path is
  `src/farmbench/runner/scripted.ts#createScriptedFarmSession` (lines 177–193) → `createRun`.
- `src/farmbench/engine/systems.ts#catalogSystemOptions` (lines 75–114) takes a ruleset id but
  declares it `_rulesetId` and ignores it; `createStandardSystems` (lines 152–220) is the only
  assembler. So no ruleset id ever branches the physics — consistent with the single-mode claim.
- `src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection` (lines 138–149) treats a
  mixed-ruleset leaderboard as a rejection; with a single literal it always returns
  `{ rejected: false, reason: 'single ruleset' }`. `lat.md/architecture.md` already calls it a
  "no-op defensive guard".

## What is broken or missing

- **`livestockDetail` is accepted but ignored at resolution.** `RunConfigSelection.livestockDetail`
  (`run-config.ts:22`) is forwarded by `createRun` (`facade.ts:154–156`) and by
  `ScriptedRunOptions.livestockDetail` (`scripted.ts:133,190–192`), but `resolveRunConfig` never
  reads it and hardcodes `individual` at line 235. An explicit `livestockDetail: 'herd'` is
  silently dropped, with no `ignoredArgs`/notice. `resolveLivestockDetail` (`run-config.ts:128–140`)
  exists and validates `herd|cohort|individual`, but its only live caller is
  `src/farmbench/runner/results.ts:601` (a provenance default), not run creation. The *consumer*
  is live — `src/farmbench/engine/livestock.ts:546–547` reads
  `state.runConfig?.livestock?.detail ?? 'herd'` in the livestock tick — so the seam is real but
  unreachable from the public selection. (Prior audit called `resolveLivestockDetail` orphaned;
  that specific claim is now stale — see `README.md#Resolved since prior audit`.)
- **`mixedRulesetRejection` is advisory-only.** Its only callers are
  `tests/unit/runner/results.test.ts:192,196`; no engine/runner/leaderboard code invokes it. A
  published rule with no live caller is a comparability gap, even if the single literal makes it
  vacuous today.

## Fix

- In `resolveRunConfig`, consume `selection.livestockDetail` through `resolveLivestockDetail`
  (e.g. `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }`) and decide a
  documented policy for non-default values under `realism_v1` (accept as a fidelity change, or
  reject with a coded error). Do not silently drop it.
- Either wire `mixedRulesetRejection` into `src/farmbench/runner/results.ts#buildLeaderboard`
  (check every record's `rulesetId` before ranking) or delete it from the public surface so it is
  not mistaken for an enforced gate.

## Evidence

**source-verified** — `run-config.ts#resolveRunConfig`/`#resolveLivestockDetail`,
`facade.ts#createRun`, `scripted.ts#createScriptedFarmSession`, `livestock.ts` (tick consumer),
`results.ts:601`, `authorized-probe.ts#mixedRulesetRejection`. No runtime probe was run.
