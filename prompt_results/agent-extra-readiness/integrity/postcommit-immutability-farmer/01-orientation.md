# Stage 1 — Orientation

**Lens question:** before any mutation, can an AI agent see committed ledger/event rows and their
integrity metadata? Does `buildObservation` project the relevant state, and can the enabling read
tools actually be called?

**Evidence label:** source-verified (docs and source read in this checkout). No runtime probe was
run in this audit; the operator brief restricts this run to static evidence.

## Contract

- [[lat.md/tools.md#Observations]]: `buildObservation` projects fields, herds, work orders,
  alerts, deadlines, notices, **postings**, and the previous-day result into one `Observation`.
- [[lat.md/persistence.md#Persistence]]: the store is the durable audit trail; "Verification
  happens on read, not on write alone: a changed state cannot match its stored digest, a changed
  ledger or event row cannot match its per-row hash".
- [[lat.md/provenance-integrity.md#Provenance and integrity]]: readers re-derive rather than
  trust. The canonical chain spans **two hash families** — `canonicalHash` (domain-prefixed) for
  state identity, and raw SHA-256 over serialized bytes for persisted snapshot/ledger rows.
- [[lat.md/state-model.md#Canonical envelopes]]: `writeSnapshotImpl` hashes state on commit and
  `parseSnapshotRow` recomputes it on read.

## Implementation trace

- Agent entry: `get_observation` in `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  (order 0, phase `*`) calls `buildObservation` and appends `evidenceStatusSummary` and seeded
  rumours.
- Postings/events: `src/farmbench/engine/observe-views.ts#buildObservationTail` builds
  `dayEvents` (`state.events` filtered to the current day, lines 5236–5252) and `postings`
  (`state.ledger.postings` filtered to the current day, lines 5253–5270), projected as
  `DayPostingObservation` (`src/farmbench/engine/observe.ts:2095`) and `DayEventObservation`
  (`observe.ts:2104`).
- Every tool envelope carries `stateHash` and `navCents` for the current in-memory state
  (`src/farmbench/runner/dispatcher.ts#envelope`, lines 703–753), computed through
  `src/farmbench/engine/facade.ts#stateHash` → `canonicalHash` (the domain-prefixed family).
- The only store-backed agent read is `get_grid_status`
  (`src/farmbench/tools/registry/grid.ts#gridToolEntries`), which receives `db`/`runId` from the
  dispatcher context (`dispatcher.ts:1537–1554`) and calls
  `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots`, which re-verifies each
  grid record hash.
- Operator view: `/api/runs/:runRef/integrity` in `src/_elysia/app/src/routes/runs.ts`
  (lines 735–806) reports schema versions, a save cursor, commit rows, and a trial balance from
  the latest snapshot.

## What works

1. An agent can see the current day's committed postings (id, memo, phase, tick, entries) and
   events (id, eventId, name, phase, severity) without hidden state.
2. Every envelope publishes a state hash, so an agent can notice that its own state changed
   between two calls (`stateHashBefore` is added for unchanged results,
   `dispatcher.ts:968–994`).
3. `get_grid_snapshot`-adjacent reads (`get_grid_status`) do verify persisted row digests; a
   tampered grid record throws `PersistedDataError` instead of being shown.
4. The observation is bounded and sorted deterministically, so orientation does not depend on
   object insertion order.

## What is broken or missing for an AI agent

1. **No integrity metadata on committed rows in the observation.** `DayPostingObservation` and
   `DayEventObservation` carry no row digest, watermark, snapshot id or verification verdict.
   An agent cannot tell whether what it sees is the persisted row or an in-memory rewrite.
   (Finding F5.)
2. **No agent tool reads the normalized ledger/event evidence.** `RunStore.readLedgerEvidence`
   and `readEventEvidence` exist (`src/farmbench/persistence/run-store.ts:593–598`) but are only
   called from the dashboard route (`src/_elysia/app/src/routes/runs.ts:593–599`), not from any
   registered tool. The persona cannot audit a posting after the day rolls over.
3. **The dashboard `/integrity` view never calls the row verifiers.** It checks ledger balance on
   the latest snapshot and lists snapshot metadata, but does not surface
   `readLedgerEvidence`/`readEventEvidence`, so a row-hash failure is invisible there even though
   the route is named "integrity".
4. **Two different values are displayed under the name `stateHash`.** The run detail returns
   `manifest.stateHash` (`src/_elysia/app/src/redact.ts:119`, written by
   `run-manifest.ts#writeRunManifest` as `canonicalHash(state)`) and `latest.stateHash`
   (`runs.ts:472`, the plain SHA-256 from `state_snapshot.state_hash`). For the same state these
   strings differ, which reads like tampering. (Root cause shared with F2.)
5. **Documented read arguments are unreachable.** The generated provider schema for read tools is
   narrowed by `readToolArgKeys` (`src/farmbench/tools/registry.ts:303–380`) and closes with
   `additionalProperties: false` (`registry.ts:435–465`). As a result `get_observation` cannot
   receive `mode: 'delta'` or `includeProvenanceGapReport`, `get_cash_flow_statement` cannot
   receive `monthly` or `category`, and `get_nav_breakdown` cannot receive `section`, although the
   handlers read them (`observe.ts:322–329`, `finance-tax.ts:487–497`,
   `observability.ts:1456–1471`) and docs advertise `mode`/`includeProvenanceGapReport`
   ([[lat.md/providers.md#Agent observability]], [[lat.md/catalog-domains.md#Registers and realism data]]).
   `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:252–327`) rejects them at the
   boundary. (Finding F6.)

## Fix

- Add a read-only `get_run_integrity` (or extend `get_records_status`) that returns schema
  version, watermarks, latest snapshot hash, and the verified ledger/event row counts plus any
  `PersistedDataError` code; it must call `readLedgerEvidence`/`readEventEvidence`, not a second
  parser.
- Attach `snapshotId` and the row digest to each `DayPostingObservation`/`DayEventObservation`, or
  clearly label the slice as an unverified state projection.
- Use one hash family for every field named `stateHash` (see F2), or rename the persisted one to
  `stateDigest` and publish the family in the field name.
- Add `mode`, `includeProvenanceGapReport`, `monthly`, `category` and `section` to
  `READ_ARG_ALLOWLIST` (or stop narrowing described handler keys), and add a schema-parity test
  for every handler-read argument on read tools.
