# 01 — Orientation

Do observation tools surface committed rows and their integrity metadata before any mutation?

**Verdict:** Partially. Read tools work and disclose the **state identity** (`stateHash`) before any mutation, but no public tool exposes persisted snapshot/ledger/event rows or their per-row hashes/verification status.

## Docs that define intent

- [[lat.md/provenance-integrity.md#Snapshot integrity]]: "Snapshots store a state hash and re-verify it on every read."
- [[lat.md/persistence.md]]: "Verification happens on read, not on write alone: a changed state cannot match its stored digest, a changed ledger or event row cannot match its per-row hash."
- [[lat.md/persistence-formats.md#Snapshot storage module]]: `parseSnapshotRow` verifies stored hashes on read.
- [[lat.md/design-decisions.md#Immutable state]]: the design-decision hub for immutable state.

## What works (`source-verified` + `runtime-probed`)

- `get_observation` (`src/farmbench/tools/registry/observe.ts`, `observeToolEntries`) returns the full `buildObservation` projection (`src/farmbench/engine/observe.ts#buildObservation`) **plus** `stateHash: stateHash(state)` (`src/farmbench/engine/facade.ts#stateHash`) and `navBasis`. The seed-1 probe called `get_observation`, `get_financial_report`, and `get_events` before any mutation and received `code: "OK"` from all three.
- Every dispatcher tool envelope also carries `stateHash` (`src/farmbench/runner/dispatcher.ts`, envelope builder at ~line 680-743; `outputSchema` in `src/farmbench/tools/registry.ts` declares `stateHash`), so an agent can detect whether a call changed the live state identity.
- `buildObservation` exposes the current-day activity slice: `activity.postings` (with `id`, `memo`, `phase`, `tick`, `entries`) and `activity.events` (see `DayPostingObservation` / `DayEventObservation` in `src/farmbench/engine/observe.ts`). This is the committed journal for the current day in memory.
- The enabling-tool hints in the observation (`enablingTool: 'mix_tmr'`, etc.) are boot-validated against the registered tool set by `validateToolReference` in `src/farmbench/engine/enabling-tool-integrity.ts` and `assertRegisteredToolsInstalled('session boot')` (`src/farmbench/runner/dispatcher.ts`).

## What is missing for an AI agent (`source-verified`)

- **No persisted-row integrity readout on the tool surface.** No registered tool reads `RunStore.readLedgerEvidence`, `readEventEvidence`, `readSnapshotStates`, or `listSnapshots` — those are called only by the CLI and web routes (`src/farmbench/cli/commands/timeline.ts:38`, `src/_elysia/app/src/routes/runs.ts:288`, `src/farmbench/cli/commands/replay.ts:225,357,505`). An agent cannot query a snapshot's `state_hash`, a posting's `row_hash`, or whether a stored row passed verification.
- **No historical ledger read.** `get_observation` exposes only the current day's postings (`activity.postings`); `get_financial_report` (`src/farmbench/tools/registry/observe.ts:709`) returns aggregates, not posting rows. An agent cannot re-read a committed posting from an earlier tick.
- **Agent-visible `stateHash` is a different hash family.** `get_observation` returns the domain-prefixed `canonicalHash` (`src/farmbench/core/canonical.ts#canonicalHash`), while persisted rows carry the raw `sha256HexUtf8(canonicalStringify(state))` and per-row payload digests (`src/farmbench/persistence/snapshot-storage.ts`). The crosswalk exists in `src/farmbench/validity/state-identity.ts` but is not on the tool surface, so an agent cannot compare its observation hash to a stored row hash.

## Fix

1. Add a read-only observe tool (e.g. `get_ledger` / `get_integrity_report`) to `src/farmbench/tools/registry/observe.ts` that returns, bounded and paginated: `snapshotId`, `stateHash` (already exposed), `verified: true`, and recent posting summaries with `postingId` + verification status. Wire it to `RunStore.readLedgerEvidence` via the dispatcher context (which already has `session.persistence.store`/`runId` at `src/farmbench/runner/dispatcher.ts:1588-1592`).
2. Extend `get_financial_report` with an optional `includePostings` / `cursor` window so an agent can re-read committed historical postings.
3. Expose the `state-identity.ts` crosswalk so the observation hash can be compared with the persisted `state_hash`.

## Evidence

- `runtime-probed`: `probes/probe-postcommit.seed1.ts` → `orientation` block (`get_observation` / `get_financial_report` / `get_events` all `OK`; 1 opening posting, 0 events before mutation).
- `source-verified`: `src/farmbench/tools/registry/observe.ts` (`get_observation`, order 0), `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/dispatcher.ts` envelope `stateHash`.
