# Batch-rollback farmer — readiness audit index

Scope: one narrow systems lens — **does a failed `invokeBatch` restore every mutable seam the session snapshot actually captures, live and observably?** The audit adopts the persona of an agent driving a 365-day season through public tool calls, then runs fixed `--seed 1` intra-batch probes: from one session, capture mutable state, submit a `invokeBatch` whose early steps mutate grid/work-order state and whose later step fails, and compare that same session immediately before and after the failed batch. It does not audit broad profitability, nutrient or market tech trees, or household/succession mechanics. No live model provider was invoked; no `src/`, `tests/`, or `lat.md/` file was modified.

## Probe setup

All observed values below were produced with the repaired toolchain (`bun` 1.4.4) and the unique data dir `FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-09`. Probe scripts were executed from `/tmp/opencode/` (outside the repository), so this remains a docs-only audit. Other processes are concurrently editing `src/`; every source line number was re-read immediately before citation, and every reported result is an actual command/probe output rather than a reconstructed one. No probe failed to parse from a transient edit, so no mirror was needed.

| Probe | Command | Observed |
|---|---|---|
| Environment | `export PATH="/workspace/.tools:$PATH"; bun --version` | `1.4.4` |
| Installed-tree smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, day 2 morning, hash `e4f7b0d0…` |
| Orientation | `bun /tmp/opencode/probe-09-explore.ts` | seed-1 standard has one field `F-001`; `get_document` with unknown id is `OK` (not a failure); unknown tool → `UNKNOWN_TOOL`; `realism_v1`/`cellM:1` field carries `gridRef`, and `advance_one_day` fills `gridWorld.store` (size 1) |
| Intra-batch rollback | `bun /tmp/opencode/probe-09-rollback.ts` | scenario 1: work-order + `resumeConditions` restored (hash `2206d23d…`), clock ticks 0, transcript 1→1, idempotency 1→1, rounds 1→2, but returned step envelopes still say `ok:true` with `WO-002` and `min_soil_temp:99`; scenario 2: grid digest `e3bb0fda…` and ticks 4 restored; scenario 3 control: 2 orders committed |
| Grid / observability | `bun /tmp/opencode/probe-09-grid.ts` | direct grid tick changes digest `003f5f0c…`→`e3bb0fda…` and checksum `null`→`72709aeb`; a mid-batch read after `advance_one_day` still reports checksum `72709aeb` while the batch-envelope says day 3 and final state is day 2; `get_work_orders` exposes `resumeConditions`/`pausedDay`, `get_grid_status` exposes checksum/moisture/paged cells only |
| Full-state + grid helper | `bun /tmp/opencode/probe-09-full.ts` | full `--seed 1` state hash `9a9a3687…` identical before and after a failed batch; direct cell corruption (`checksum`, `lodWarned`, `thermal[0]`) fully restored by `restoreSessionMutable` |
| Season (persona year) | `bun /tmp/opencode/probe-09-season.ts` | 1460 ticks, 0 failures, final hash `8a648f99…`, `navCents: 19359296` (`end_day` used in reflection; the earlier in-script loop that used only `end_phase` stalled at tick 974 and is not used as evidence) |
| 3-strike contrast | `bun /tmp/opencode/probe-09-strike.ts` | 3 failing batches → `UNKNOWN_TOOL` ×3, `failureCounts {}`, `lockedCalls []`; 3 plain `invokeTool` → third `LIMIT_REACHED`, `lockedCalls ['no_such_tool_09:{}']` |
| Skip-later calls | inline `bun -e` | 3-call batch with failure at index 1 returned only 2 results; the later mutating call was skipped; final work orders 0 |
| Persistence rollback | `bun /tmp/opencode/probe-09-persist.ts` | checkpoint `{dayLogId:0,snapshotId:1,transcriptId:0}` before and after; snapshot rows 1→1; clock back to day 1 ticks 0 |
| Observation shape | inline `bun -e` | `get_observation` has 36 keys; its `workOrders` view has 13 keys with **no** `resumeConditions`/`pausedDay`; `get_work_orders` has both |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about mutable state before submitting a batch.
2. [Snapshot](02-snapshot.md) — exactly what `snapshotSessionMutable` deep-clones and what it holds by reference.
3. [Batch execute](03-batch-execute.md) — in-order application through the tool path and the batch guard rails.
4. [Failure trigger](04-failure-trigger.md) — deterministic abort on the first failed envelope and skipping of later calls.
5. [Restore](05-restore.md) — watermark, transcript, idempotency, and store-watermark restoration.
6. [Grid residue](06-grid-residue.md) — deep-cloned raster round-trip and remaining grid observability gap.
7. [Resume/carry-over residue](07-resume-carryover-residue.md) — work-order carry-over fields inside `run.state`.
8. [Evidence and settlement](08-evidence-and-settlement.md) — before/after comparison, diagnostics, and provider/play telemetry.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — a failed batch erases its own failure counts, so the documented 3-strike phase lock never engages through `invokeBatch`, the provider loop, or human play.
2. **High** — the batch returns `ok:true` envelopes for mutations it just rolled back (stale `stateHash`/`navCents`, no rollback marker), and provider telemetry logs the round as `completed` with no error code.
3. **Medium** — no public read exposes `GridTickSnapshot`; raster rollback is only indirectly visible through an 8-hex checksum, so dirty-bit/thermal residue cannot be confirmed.

Severity summary: **0 Critical, 2 High, 2 Medium, 3 Low** (7 findings).

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/runner-internals.md#Session snapshots and perturbation`, `lat.md/runner-internals.md#Guards, limits, and validation`, `lat.md/runner-internals.md#Turn transcripts`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tools.md#Observations`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/simulation.md#Phase clock`, `lat.md/state-model.md#Core and extensions`, `lat.md/design-decisions.md#Immutable state`, `lat.md/spatial-realism.md#Grid snapshots`, `lat.md/public-api.md#Tool envelopes`, `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/testing-readiness.md#Guard coverage`, `lat.md/agent-readiness.md#V2 re-analysis (current implemented state)`.
