# 3. Dry-run survival during Night

**Verdict: FAIL (source-verified + runtime-probed).**

## Contract / docs

`lat.md/simulation.md#Phase clock` — dry-run previews (which run on cloned state) remain callable at Night; `lat.md/tool-domains.md#Dry run` — `invokeDryRun` runs the preview without touching farm state.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher.ts:1068-1074` rejects when `!isInteractivePhase(clockPhase) && !rejectionRead && name !== 'end_phase' && name !== 'end_day'`; there is no `dry_run` exemption.
- **source-verified** — `src/farmbench/tools/dry-run.ts#withDryRun:60-67` spreads the tool without setting `readOnly:true`; `src/farmbench/tools/registry-types.ts#isReadOnlyTool` recognises only explicit `readOnly:true` or a `get_` name, so a dry-run mutation tool is not a `rejectionRead`.
- **runtime-probed** — with `clock.phase='night'`, `invokeTool(session,'pause_work_order',{id:'WO-999',dry_run:true})` → `PHASE_NOT_ALLOWED` (same as the plain mutation). `invokeDryRun` itself is side-effect free (`dry-run.ts:27-57`) but only direct callers can reach it.

## What works

The dry-run wrapper itself is correct and non-mutating when reached directly.

## What is broken / missing

The documented planning path is unavailable exactly when it is most needed: an agent cannot safely preview a Night-blocked mutation (NG-01, High).

## Fix

Add `&& asRecord(args)['dry_run'] !== true` to the night-gate condition in `invokeToolCore`, keeping write suppression in `invokeDryRun`; add a dispatcher test for a Night dry-run of a mutation tool.
