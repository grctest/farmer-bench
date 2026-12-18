# Stage 1 — Orientation

Question: before a commit, can the agent see where it is, what it has already committed, and what it is about to append?

## What the agent can see

The agent's per-round window is built by `src/farmbench/engine/observe.ts#buildObservation` and delivered through `get_observation` / the provider prompt. The fields that orient a committing agent are real:

- `Observation.yearIndex`, `Observation.day`, `Observation.phase`, `Observation.tick` (`observe.ts` `Observation` interface) come from the clock, so the agent always knows the phase it is in.
- `Observation.rounds` (`used`/`left`/`max`/`phase`) is filled from the dispatcher round budget, and every tool envelope repeats `roundsUsed`/`roundsLeft` plus a `ROUND_BUDGET_LOW` advisory (`runner/dispatcher.ts#withCurrentRoundMetadata`).
- `Observation` also carries `capacity`, `notices`, `cashFlow`, `pendingInputs`, `workOrderIds`, `domains`/`capabilities`, and a bounded transcript; the dispatcher adds `phaseClosed` when a phase closes at the round limit.
- `get_grid_status` (`tools/registry/grid.ts#gridToolEntries`) is the only tool that publishes a persistence id at all: `snapshotId` plus `snapshotLayers` bound to the newest `state_snapshot` row (`persistence/grid-snapshots.ts#gridSnapshotStatus`).

## What the agent cannot see

No tool exposes the append watermarks, the session checkpoint, day-log ids, snapshot ids as a cursor, or transcript ids:

- `run_meta.posting_watermark` / `event_watermark` never leave `persistence/snapshot-storage.ts` (grep: the only writers/readers are `readWatermarks`/`writeWatermarks` called from `persistLedgerAndEvents`; no tool, observation or dashboard route reads the columns).
- `RunCheckpoint` (`dayLogId`/`snapshotId`/`transcriptId`) is computed by `run-store.ts#checkpointRun` and exposed only on the operator dashboard integrity page as `saveCursor` (`src/_elysia/app/src/routes/runs.ts` `/api/runs/:runRef/integrity`). It is not persisted and not part of the agent tool surface.
- The provider prompt's "today's transcript" is bounded to the last five entries and omits prompt fingerprints (`providers/prompt.ts#buildDayPrompt`), so an agent cannot reconstruct exactly which of its calls are already durable.

## Assessment

Orientation is **adequate for acting** but does not satisfy a literal "surface current watermark/cursor values before a commit" reading. The omission does not change any agent decision: phase advancement, idempotency and dedupe are dispatcher-owned, and an agent that re-issues a call gets the cached envelope rather than a duplicate row. The gap is therefore recorded as [F-10](../findings-and-fixes.md#f-10-low) (unobservable cursor), not as a blocker. The enabling tool `get_grid_status` is registered and available in every phase, so the one cursor-like readout that exists is reachable rather than a phantom.

Evidence: source-verified (`engine/observe.ts`, `runner/dispatcher.ts`, `persistence/snapshot-storage.ts`, `_elysia/app/src/routes/runs.ts`, `tools/registry/grid.ts`).
