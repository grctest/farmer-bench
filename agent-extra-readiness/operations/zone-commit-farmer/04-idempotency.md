# Stage 4 — Idempotency

## Question

Is a repeated completion of the same zone a no-op?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage encoding and zone commits` (line 21) promises zone commits scale effects by covered fraction; `lat.md/engine-support.md#Zone commits and spatial health` (line 57) names `applyZoneCompletion` as the committer. The source contract is explicit: `zone-commit.ts:13-14` says "re-committing a zone is a strict no-op returning the identical state reference," and `work-orders.ts:958-975` says `commitZone` returns the identical order when already committed. `lat.md/tools.md#Dispatcher sessions` (line 17) describes dispatcher-level idempotency keying, but that is a different layer.

## What works

- When the caller passes an **already stamped** order, `applyZoneCompletion` is idempotent: `order.committedZones?.includes(zoneId)` at `zone-commit.ts:74` returns `{state, committed:false, event:null}`. Probe `composition.ts#idempotency`: after committing Z-01 and Z-02, re-applying Z-01 gave `committed: false`, `sameStateRef: true`, `residueUnchanged: true`, `event: null`.
- The live scheduler path never feeds an already-committed zone back into the loop: `newlyCompletedZones(prev, next)` (`work-orders.ts:946-956`) only returns zones that transitioned from `<100%` to `100%`, and `commitZone` (`work-orders.ts:963-975`) is called once per newly completed zone at `scheduler/index.ts:459`.

## What is broken or missing for an AI agent

- **The idempotency guard is not self-contained.** `applyZoneCompletion` never writes the stamp (`void commitZone;` at `zone-commit.ts:89`); it trusts the caller to have stamped the order. Probe `composition.ts#applyStamp`: caller `committedZones` stays `[]`, and the returned state has no updated work order.
- **Repeated completion with the same unstamped order double-applies and reports success.** Probe `final.ts#doubleApply`: residue `1000 → 707.106` (first call) `→ 500.0` (second call on the same order), with `secondCommitted: true`. The "strict no-op" contract is false for a direct caller. This is the suspected double-stamp seam: the stamp is set *outside* the helper, so retry discipline depends on an external step the helper does not enforce.
- **The agent cannot retry a completion through the public tool surface.** Probe `dispatcher.ts`: no `commit_zone`/`apply_zone` tool exists; `applyZoneCompletion` and `applyZoneDECommit` are not re-exported by `src/farmbench/public/**`. The persona's "retries a completion to test idempotency" step has no tool to call.
- **Dispatcher idempotency does not cover this path.** `invokeTool` idempotency keys on tool name + args + phase + round (`lat.md/tools.md#Dispatcher sessions`), but since no commit tool is registered there is no keyed retry to exercise.

## Fix

1. Make `applyZoneCompletion` stamp internally and return the stamped order in `ZoneCommitResult`; remove the external `commitZone` call at `scheduler/index.ts:459` (or keep it as a verified no-op). Preserve the pre-effect guard and identical-state-reference return on re-entry.
2. Add a regression test: call `applyZoneCompletion(state, order, zone, clock)`, then call it again with the returned order; assert `committed:false` and `state === previousState`.
3. Provide a read-only `get_zone_commit_status` tool plus a guarded `recommit_zone` debug tool that invokes the helper with the persisted committed order, so idempotency is observable through the public surface.

## Evidence citations

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` (guard `:74`, dead `void commitZone` `:89`); `src/farmbench/engine/scheduler/work-orders.ts#commitZone:963-975`; `src/farmbench/engine/scheduler/index.ts:459`; `--seed 1` probe fields `idempotency`, `doubleApply`, `applyStamp`, `hasCommitZoneTool`.
