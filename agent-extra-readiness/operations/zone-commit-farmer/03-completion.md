# Stage 3 — Completion

## Question

Does `applyZoneCompletion` fold exactly one zone into the field result through a live caller?

## Intended contract (docs)

`lat.md/engine-support.md#Zone commits and spatial health` (line 57): `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` commits completed zones. The module's own contract (`zone-commit.ts:1-15`) says it applies one proportional zone effect and stamps the idempotent bit so a re-commit is a strict no-op. `lat.md/scheduler.md#Coverage and zones` (line 17) names `commitZone` as the zone locker and `isOrderCoverageComplete` as the closure decision.

## What works

- The live-caller chain is real and functional: `scheduler/index.ts#runScheduler:446-479` iterates `newlyCompletedZones(order, advanced)` and calls `applyZoneCompletion(base, committed, zoneId, completedClock)`, accumulating results into `zoneFieldState`, which is merged into the returned state at `scheduler/index.ts:662-665`. Probe `dispatcher.ts` confirmed a zoned till order (`zones:[{id:'Z-01',acres:40}]`) created via `start_work_order`, bound via `activate_work_order`, completed after two `end_phase` advances with `committedZones: ['Z-01']`, `zoneProgress: {Z-01:100}`, `coverage.doneAcres: 40`.
- One zone is folded per call. Probe `composition.ts` with two 20-acre zones: residue `1000 → 707.1` after Z-01 and `→ 500.0` after Z-02; each call returns `committed: true` and emits one `ZONE_COMPLETE` event object (`zone-commit.ts:84-88`).
- Double-application from the whole-field path is avoided: `scheduler/index.ts:1197-1203` skips `applyFieldOperationCompletion` for zoned C-owned orders, and `crop-zone-commit.ts:6-9` documents the same guard for D/E ops. Probe `composition.ts` shows the final zoned residue equals one conventional whole-field factor (0.5), not 0.5².
- The stone/bale "final zone only" cases (`zone-commit.ts:154-173`) correctly gate integral effects on `(committedZones.length + 1) >= zones.length`.

## What is broken or missing for an AI agent

- **`applyZoneCompletion` does not stamp the commit bit itself.** It imports `commitZone` but the only use is `void commitZone;` at `zone-commit.ts:89`. The caller separately stamps at `scheduler/index.ts:459` (`committed = commitZone(committed, zoneId)`). Probe `composition.ts#applyStamp`: after `applyZoneCompletion`, the caller's `committedZones` is still `[]` and the returned state carries no updated work order. The "stamps the idempotent bit" contract is implemented outside the named helper.
- **Consequences on the retry path:** an agent or tool that calls the helper with the same, unstamped order twice double-applies the field effect and reports success (stage 4).
- **No public tool reaches this path.** The registry exposes only `get_zone_detail`, `get_zone_alerts`, `get_management_zones`, `start_work_order`, `activate_work_order`, etc. Probe `dispatcher.ts`: `hasCommitZoneTool: false`; no zone/apply/commit tool in `availableTools`. The dispatcher cannot directly complete a zone, so "completion" is only observable as a scheduler side effect.
- **`isOrderCoverageComplete` is documented as the closure decision but has no live caller.** `grep` across `src/`, `scripts/`, `tests/` finds only the definition at `work-orders.ts:940`; closure is actually `progressPct >= 100 ? completeWorkOrder(next)` at `work-orders.ts:911`.

## Fix

1. Move the stamp into `applyZoneCompletion`: return the newly committed `order` in `ZoneCommitResult` (e.g. add `order: WorkOrderState`), call `commitZone` before returning, and drop the separate `commitZone` call at `scheduler/index.ts:459`. Keep the pre-effect `committedZones.includes(zoneId)` guard so a re-entry returns the identical state reference.
2. Either wire `isOrderCoverageComplete` into the closure decision at `work-orders.ts:911` or delete it and correct `lat.md/scheduler.md#Coverage and zones`.
3. Expose a read-only `get_zone_commit_status` tool (and, if retries must be tool-testable, a guarded `recommit_zone` tool) so completion state is reachable from the public surface.

## Evidence citations

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91`, dead `void commitZone` `:89`; `src/farmbench/engine/scheduler/index.ts:446-479`, `:662-665`, whole-field skip `:1197-1203`; `src/farmbench/engine/scheduler/work-orders.ts#newlyCompletedZones:946`, `#commitZone:963`, `#isOrderCoverageComplete:940`, closure `:911`; `--seed 1` probe fields `finalCommittedZones`, `finalCoverageDoneAcres`, `applyStamp`, `hasCommitZoneTool`.
