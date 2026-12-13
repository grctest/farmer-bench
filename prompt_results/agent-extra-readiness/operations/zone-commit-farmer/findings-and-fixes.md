# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch), so every finding cites a file/symbol pair and its live-caller chain instead of an observed dispatcher result.

Counts: Critical 0 · High 1 · Medium 0 · Low 3.

- [FB-06-01 - Zone-committed inventory is discarded by the dispatch reconciliation (High)](#fb-06-01)
- [FB-06-02 - The replay no-op from applyZoneCompletion is ignored; D/E commits lack a commit-bit guard (Low)](#fb-06-02)
- [FB-06-03 - Incomplete-zone refusal is a TypeError (harness-classified) (Low)](#fb-06-03)
- [FB-06-04 - Zone composition is not observable (Low)](#fb-06-04)

## FB-06-01

**Zone-committed inventory is discarded by the dispatch reconciliation.** High.

- Where: `src/farmbench/engine/scheduler/index.ts` dispatch loop zone commits (`:1130-1168`) and final reconciliation (`:1486-1513`); inventory mint `src/farmbench/engine/crop-zone-commit.ts:1150-1215`; skipped re-settlement `src/farmbench/engine/scheduler/index.ts:2576-2590`; no-op harvest completion hook `src/farmbench/engine/crop-operations.ts:1645-1656`.
- Live-caller chain: `runTick` -> `scheduler` system -> `runScheduler` -> `advanceWorkOrder` (zone completes) -> `applyZoneCompletion`/`applyZoneDECommit` -> `zoneFieldState` -> final `next` with `inventory: seedState.inventory` -> `createSchedulerSystem` completion settlement -> phase commit.
- Why it is a defect: `applyZoneDECommit` appends harvest crop and straw-bedding lots to `state.inventory`, but the reconciliation takes inventory from `seedState`, which never sees zone commits (`seedState` is only reassigned by seed consumption at `:1447`). Later settlement for zoned D/E orders is explicitly skipped, so the lots are lost. The order and field still show the zone as harvested, so the loss is silent.
- Fix: reconcile instead of overwrite - carry `zoneFieldState` as the base for subsequent seed consumption, or apply the seed-consumption delta onto `zoneFieldState.inventory`. Add a `runScheduler`-level regression test for zoned harvest inventory.
- Evidence status: source-traced; **not re-probed** - the top item to confirm with a fixed-seed dispatcher probe when probes are allowed.

## FB-06-02

**The replay no-op from applyZoneCompletion is ignored; D/E commits lack a commit-bit guard.** Low.

- Where: `src/farmbench/engine/scheduler/zone-commit.ts:75-77`; caller `src/farmbench/engine/scheduler/index.ts:1137-1165`; `applyZoneDECommit` `src/farmbench/engine/crop-zone-commit.ts:747-1490`.
- Live-caller chain: `runScheduler` -> `newlyCompletedZones` -> `applyZoneCompletion` -> caller re-commits and runs `applyZoneDECommit` regardless of `result.committed`.
- Why it is a defect: the no-op contract exists but is not honored; D/E effects (fertilize/spray/irrigate/terminate/harvest) have no committedZones guard of their own (only `plant` re-checks the stand), so any future replay path would double-apply. Today `newlyCompletedZones` prevents it.
- Fix: `if (!result.committed) continue;`, and guard `applyZoneDECommit` with the commit bit.
- Evidence status: source-verified; not re-probed.

## FB-06-03

**Incomplete-zone refusal is a TypeError (harness-classified).** Low.

- Where: `src/farmbench/engine/scheduler/zone-commit.ts:72-74`; classifier `src/farmbench/tools/tool-codes.ts:944-958`.
- Live-caller chain: any future caller -> `applyZoneCompletion` -> `TypeError` -> `classifyToolError` -> `HARNESS_ERROR` (`harness: true`).
- Why it is a defect: a domain precondition (zone not complete) is reported as a harness fault; the sole current caller filters complete zones, so it is latent. There is also no public tool to commit a zone on demand, so the persona cannot retry a completion through the tool surface.
- Fix: throw a `FarmBenchError`/`ToolInputError` with a domain code; optionally expose an idempotent `commit_zone` tool.
- Evidence status: source-verified; not re-probed.

## FB-06-04

**Zone composition is not observable.** Low.

- Where: `src/farmbench/engine/scheduler/zone-commit.ts:85-89` (`ZONE_COMPLETE` has no factor/before/after); `src/farmbench/engine/observe.ts:1007-1060,1651-1680`; `src/farmbench/engine/observe-views.ts:4183-4205`.
- Live-caller chain: scheduler commit -> effect stream -> notice; agent reads the field slice and raw orders.
- Why it is a defect: the agent can see residue/stone/weed pressure and `zoneProgress`, but not the per-zone factor, the composed multiplier, or `committedZones` in the compact view, so it cannot verify that a commit did what it expected before acting.
- Fix: publish `committedZones` and a `zoneComposition` view (`factorPerZone`, `composedFactor`, `maskMode`) in `WorkOrderObservation`, and include the zone's scalar deltas in the `ZONE_COMPLETE` record.
- Evidence status: source-verified; not re-probed.
