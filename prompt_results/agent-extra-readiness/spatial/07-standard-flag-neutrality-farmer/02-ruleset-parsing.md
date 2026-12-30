# 2. Ruleset parsing

Goal: drive `resolveRunConfig`; is `realism_v1` the only ruleset resolved, and
is it stamped exactly as documented?

## What works

- `resolveRunConfig` (`src/farmbench/engine/run-config.ts:205`) returns a
  literal `rulesetId: 'realism_v1'` (line 237). `RunConfigSelection` has no
  ruleset field, so no caller can select another ruleset.
- `assertRunConfig` in
  `src/farmbench/engine/state/invariants-advanced-systems.ts` rejects any
  stored `rulesetId !== 'realism_v1'`, so a tampered state fails the invariant
  gate.
- Runtime probe (seed 1): `resolveRunConfig(catalog, {})` and
  `resolveRunConfig(catalog, { spatial: SPATIAL_DEFAULTS })` both returned
  `rulesetId = realism_v1`.
- `catalogSystemOptions` (`src/farmbench/engine/systems.ts:85`) accepts a
  ruleset id and a run config but does not read them, so the ruleset cannot
  change the system set.
- Documentation matches: `lat.md/architecture.md#Rulesets and comparability`
  and `lat.md/design-decisions.md#Realism behind data presence`.

## Adjacent dead parameter

- `RunConfigSelection` (line 24) declares `livestockDetail?: LivestockDetail`
  and `createRun` / `scripted.ts` forward it, but `resolveRunConfig` ignores it
  and hardcodes `livestock: { detail: 'individual' }` (line 238).
  `resolveLivestockDetail` (`run-config.ts:131`) has only one live caller,
  `runner/results.ts:603`, and is never called by `resolveRunConfig`.
- Runtime probe: passing a non-default livestock selection cannot change
  `state.runConfig.livestock`; the field is inert (finding F3).

## Fix

- In `resolveRunConfig`, use `resolveLivestockDetail(selection.livestockDetail)`
  instead of the literal, or delete the dead `livestockDetail` field from
  `RunConfigSelection` and the forwarding in `createRun`/`scripted.ts` to keep
  the API honest.
